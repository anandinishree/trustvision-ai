import asyncio
import hashlib
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app.core.config import Settings
from app.ml.image.inference import ImageInference, InferenceUnavailable
from app.schemas.analysis import AnalysisResponse
from app.services import database
from app.services.media_analysis import analyze_pdf, analyze_video, classify_face

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MEDIA_EXTENSIONS = {"image": ALLOWED_EXTENSIONS, "video": {".mp4", ".mov"}, "pdf": {".pdf"}}


def validate_video_container(path: Path, size: int) -> None:
    # Inspect top-level ISO BMFF / QuickTime atoms without executing the file.
    atoms: set[bytes] = set()
    offset = 0
    with path.open("rb") as source:
        for _ in range(10000):
            if offset == size:
                break
            source.seek(offset)
            header = source.read(8)
            if len(header) != 8:
                raise HTTPException(415, "Invalid MP4 or MOV container.")
            length, atom = int.from_bytes(header[:4], "big"), header[4:]
            minimum = 8
            if length == 1:
                length = int.from_bytes(source.read(8), "big")
                minimum = 16
            elif length == 0:
                length = size - offset
            if length < minimum or offset + length > size:
                raise HTTPException(415, "Invalid MP4 or MOV container.")
            atoms.add(atom)
            offset += length
        else:
            raise HTTPException(415, "Video container has too many elements.")
    if b"mdat" not in atoms or not ({b"moov", b"moof"} & atoms):
        raise HTTPException(415, "Video container is missing media or movie data.")


def validate_pdf(path: Path, size: int) -> None:
    with path.open("rb") as source:
        header = source.read(8)
        source.seek(max(0, size - 4096))
        tail = source.read()
    if not header.startswith(b"%PDF-") or b"%%EOF" not in tail:
        raise HTTPException(415, "Uploaded file is not a supported PDF document.")


class AnalysisService:
    def __init__(self, settings: Settings, inference: ImageInference) -> None:
        self.settings = settings
        self.inference = inference
        self.records: dict[str, AnalysisResponse] = {}
        self._lock = asyncio.Lock()
        self._inference_slot = asyncio.Semaphore(1)

    async def create(self, upload: UploadFile, media_type: str | None, user_id: str) -> AnalysisResponse:
        filename = Path(upload.filename or "upload").name
        extension = Path(filename).suffix.lower()
        kind = media_type or next((key for key, extensions in MEDIA_EXTENSIONS.items() if extension in extensions), "")
        if kind not in MEDIA_EXTENSIONS or extension not in MEDIA_EXTENSIONS[kind]:
            raise HTTPException(415, "Choose an image (JPG, PNG, WebP), video (MP4, MOV), or PDF matching the selected type.")
        limit = min(self.settings.max_upload_bytes, 25 * 1024 * 1024 if kind == "image" else 50 * 1024 * 1024)

        self.settings.upload_dir.mkdir(parents=True, exist_ok=True)
        analysis_id = str(uuid.uuid4())
        temp_path = self.settings.upload_dir / f".{analysis_id}.upload"
        digest = hashlib.sha256()
        size = 0
        try:
            with temp_path.open("xb") as target:
                while chunk := await upload.read(1024 * 1024):
                    size += len(chunk)
                    if size > limit:
                        raise HTTPException(413, "File exceeds the upload size limit.")
                    digest.update(chunk)
                    target.write(chunk)
            if size == 0:
                raise HTTPException(400, "Uploaded file is empty.")
            details: dict[str, object] = {}
            if kind == "image":
                try:
                    with Image.open(temp_path) as image:
                        if image.format not in ALLOWED_FORMATS:
                            raise HTTPException(415, "File content is not a supported image.")
                        image.verify()
                    with Image.open(temp_path) as image:
                        details = {"width": image.width, "height": image.height}
                except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
                    raise HTTPException(415, "Uploaded file is not a valid supported image.") from exc
            elif kind == "video":
                validate_video_container(temp_path, size)
            else:
                validate_pdf(temp_path, size)

            safe_path = self.settings.upload_dir / f"{analysis_id}{extension}"
            temp_path.replace(safe_path)
            now = datetime.now(timezone.utc)
            record = AnalysisResponse(
                analysis_id=analysis_id,
                media_type=kind,
                status="queued",
                created_at=now,
                sha256_hash=digest.hexdigest(),
                model_name=self.inference.name if kind == "image" else f"{self.inference.name} + {'frame sampling' if kind == 'video' else 'PDF integrity'}",
                pipeline_version="media-v2",
                metadata={"file_name": filename, "file_size_bytes": size, "mime_type": upload.content_type or "", "extension": extension[1:].upper(), **details},
                evidence_summary=[f"Supported {kind} file structure checked.", "SHA-256 digest calculated on the server."],
            )
            async with self._lock:
                self.records[analysis_id] = record
            asyncio.create_task(self._process(analysis_id, safe_path, user_id))
            return record
        except Exception:
            temp_path.unlink(missing_ok=True)
            raise

    async def _process(self, analysis_id: str, path: Path, user_id: str) -> None:
        async with self._lock:
            record = self.records[analysis_id]
            self.records[analysis_id] = record.model_copy(update={"status": "processing"})
        started = time.perf_counter()
        try:
            if record.media_type in {"image", "video"} and not self.inference.ready:
                raise InferenceUnavailable(self.inference.error or "No trained checkpoint available.")
            async with self._inference_slot:
                if record.media_type == "image":
                    with Image.open(path) as image:
                        real, fake = await asyncio.to_thread(self.inference.predict, image.copy())
                    prediction, risk = classify_face(fake, self.inference.decision_threshold)
                    result = {"prediction": prediction, "real_probability": real, "fake_probability": fake,
                        "trust_score": round(100 * real, 1), "score_basis": "Face model score",
                        "risk_level": risk,
                        "evidence_summary": [f"Face model threshold: {self.inference.decision_threshold:.2f}.",
                            "Model scores are not proof of authenticity."]}
                elif record.media_type == "video":
                    result = await asyncio.to_thread(analyze_video, path, self.inference)
                else:
                    result = await asyncio.to_thread(analyze_pdf, path, self.inference)
            metadata = {**record.metadata, **result.pop("metadata", {})}
            evidence = record.evidence_summary + result.pop("evidence_summary", [])
            updated = record.model_copy(update={**result,
                "status": "completed", "metadata": metadata, "evidence_summary": evidence,
                "analyzed_at": datetime.now(timezone.utc), "processing_time_ms": int((time.perf_counter() - started) * 1000),
            })
        except InferenceUnavailable as exc:
            updated = record.model_copy(update={
                "status": "completed", "prediction": "inconclusive", "risk_level": "inconclusive",
                "error": str(exc), "evidence_summary": record.evidence_summary + ["No validated model output is available; no class prediction was fabricated."],
                "analyzed_at": datetime.now(timezone.utc), "processing_time_ms": int((time.perf_counter() - started) * 1000),
            })
        except Exception as exc:
            updated = record.model_copy(update={"status": "failed", "error": f"Media analysis failed ({type(exc).__name__}).", "analyzed_at": datetime.now(timezone.utc)})
        async with self._lock:
            self.records[analysis_id] = updated
        database.update_analysis(user_id, analysis_id, updated.model_dump_json())

    async def get(self, analysis_id: str) -> AnalysisResponse:
        async with self._lock:
            record = self.records.get(analysis_id)
        if record is None:
            raise HTTPException(404, "Analysis not found.")
        return record

    async def list(self, limit: int = 50) -> list[AnalysisResponse]:
        async with self._lock:
            records = sorted(self.records.values(), key=lambda item: item.created_at, reverse=True)
        return records[:limit]
