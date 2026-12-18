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

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


class AnalysisService:
    def __init__(self, settings: Settings, inference: ImageInference) -> None:
        self.settings = settings
        self.inference = inference
        self.records: dict[str, AnalysisResponse] = {}
        self._lock = asyncio.Lock()

    async def create(self, upload: UploadFile, media_type: str | None) -> AnalysisResponse:
        if media_type not in (None, "image"):
            raise HTTPException(415, "Phase 1 currently supports image analysis only.")
        filename = Path(upload.filename or "upload").name
        extension = Path(filename).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(415, "Supported image extensions: .jpg, .jpeg, .png, .webp.")

        self.settings.upload_dir.mkdir(parents=True, exist_ok=True)
        analysis_id = str(uuid.uuid4())
        temp_path = self.settings.upload_dir / f".{analysis_id}.upload"
        digest = hashlib.sha256()
        size = 0
        try:
            with temp_path.open("xb") as target:
                while chunk := await upload.read(1024 * 1024):
                    size += len(chunk)
                    if size > self.settings.max_upload_bytes:
                        raise HTTPException(413, "Image exceeds the configured upload size limit.")
                    digest.update(chunk)
                    target.write(chunk)
            if size == 0:
                raise HTTPException(400, "Uploaded image is empty.")
            try:
                with Image.open(temp_path) as image:
                    image.verify()
                with Image.open(temp_path) as image:
                    if image.format not in ALLOWED_FORMATS:
                        raise HTTPException(415, "File content is not a supported JPEG, PNG, or WebP image.")
                    width, height = image.size
            except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
                raise HTTPException(415, "Uploaded file is not a valid supported image.") from exc

            safe_path = self.settings.upload_dir / f"{analysis_id}{extension}"
            temp_path.replace(safe_path)
            now = datetime.now(timezone.utc)
            record = AnalysisResponse(
                analysis_id=analysis_id,
                status="queued",
                created_at=now,
                sha256_hash=digest.hexdigest(),
                metadata={"file_name": filename, "file_size_bytes": size, "mime_type": upload.content_type or "", "extension": extension[1:].upper(), "width": width, "height": height},
                evidence_summary=["File signature and decodable image content validated.", "SHA-256 digest calculated on the server."],
            )
            async with self._lock:
                self.records[analysis_id] = record
            asyncio.create_task(self._process(analysis_id, safe_path))
            return record
        except Exception:
            temp_path.unlink(missing_ok=True)
            raise

    async def _process(self, analysis_id: str, path: Path) -> None:
        async with self._lock:
            record = self.records[analysis_id]
            self.records[analysis_id] = record.model_copy(update={"status": "processing"})
        started = time.perf_counter()
        try:
            if not self.inference.ready:
                raise InferenceUnavailable(self.inference.error or "No trained checkpoint available.")
            with Image.open(path) as image:
                real, fake = await asyncio.to_thread(self.inference.predict, image.copy())
            prediction = "fake" if fake >= real else "real"
            updated = record.model_copy(update={
                "status": "completed", "prediction": prediction, "real_probability": real,
                "fake_probability": fake, "risk_level": "high" if prediction == "fake" else "low",
                "evidence_summary": record.evidence_summary + ["Prediction produced by the configured InceptionV3 checkpoint; this is not proof of authenticity."],
                "analyzed_at": datetime.now(timezone.utc), "processing_time_ms": int((time.perf_counter() - started) * 1000),
            })
        except InferenceUnavailable as exc:
            updated = record.model_copy(update={
                "status": "completed", "prediction": "inconclusive", "risk_level": "inconclusive",
                "error": str(exc), "evidence_summary": record.evidence_summary + ["No validated model output is available; no class prediction was fabricated."],
                "analyzed_at": datetime.now(timezone.utc), "processing_time_ms": int((time.perf_counter() - started) * 1000),
            })
        except Exception as exc:
            updated = record.model_copy(update={"status": "failed", "error": f"Image inference failed ({type(exc).__name__}).", "analyzed_at": datetime.now(timezone.utc)})
        async with self._lock:
            self.records[analysis_id] = updated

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
