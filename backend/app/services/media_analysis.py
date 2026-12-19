"""Bounded media sampling and PDF integrity screening.

Scores describe the evidence inspected, never a guarantee of authenticity.
"""
import math
import os
from pathlib import Path

from app.ml.image.inference import ImageInference, InferenceUnavailable


def classify_face(fake: float, threshold: float) -> tuple[str, str]:
    if fake >= threshold:
        return "fake", "high"
    if fake >= 0.5:
        return "inconclusive", "medium"
    return "real", "low"


def analyze_video(path: Path, inference: ImageInference) -> dict:
    import cv2
    from PIL import Image

    capture = cv2.VideoCapture(str(path))
    try:
        if not capture.isOpened():
            raise InferenceUnavailable("The video codec could not be decoded.")
        count = capture.get(cv2.CAP_PROP_FRAME_COUNT)
        fps = capture.get(cv2.CAP_PROP_FPS)
        if not math.isfinite(count) or not math.isfinite(fps) or count < 1 or fps <= 0 or count > 1_000_000 or count / fps > 1800:
            raise InferenceUnavailable("Video duration or frame information is unsupported.")
        count = int(count)
        sample_count = min(12, count)
        indices = sorted({round(i * (count - 1) / max(1, sample_count - 1)) for i in range(sample_count)})
        frames = []
        for index in indices:
            capture.set(cv2.CAP_PROP_POS_FRAMES, index)
            ok, frame = capture.read()
            if not ok or frame is None or frame.shape[0] * frame.shape[1] > 33_177_600:
                continue
            try:
                real, fake = inference.predict(Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)))
            except InferenceUnavailable:
                continue
            frames.append({"frame_index": index, "timestamp_seconds": round(index / fps, 3),
                           "manipulation_probability": fake, "flagged": fake >= inference.decision_threshold,
                           "note": "Largest detected frontal face"})
        metadata = {"duration_seconds": round(count / fps, 3), "sampled_frames": len(indices),
                    "analyzed_frames": len(frames)}
        if len(frames) < min(2, count):
            raise InferenceUnavailable("Too few sampled frames contain a clear frontal face.")
        fake = sum(f["manipulation_probability"] for f in frames) / len(frames)
        prediction, risk = classify_face(fake, inference.decision_threshold)
        if prediction == "real" and any(f["flagged"] for f in frames):
            prediction, risk = "inconclusive", "medium"
        return {"real_probability": 1 - fake, "fake_probability": fake,
                "trust_score": round(100 * (1 - fake), 1), "score_basis": "Face model score",
                "prediction": prediction, "risk_level": risk,
                "metadata": metadata,
                "explainability": {"is_available": True, "video_frames": frames,
                    "summary": "Mean model score across sampled frames with a detected frontal face."},
                "evidence_summary": [f"Analyzed {len(frames)} of {len(indices)} sampled frames.",
                    "Unsampled frames, other faces and audio were not assessed. Scores are not proof of authenticity."]}
    finally:
        capture.release()


def analyze_pdf(path: Path, inference: ImageInference) -> dict:
    from pypdf import PdfReader

    try:
        reader = PdfReader(path, strict=False)
        if reader.is_encrypted:
            raise InferenceUnavailable("Encrypted PDFs cannot be inspected. Upload an unencrypted copy.")
        pages = len(reader.pages)
        root = reader.trailer["/Root"].get_object()
        names = root.get("/Names", {})
        if hasattr(names, "get_object"):
            names = names.get_object()
        javascript = "/JavaScript" in names or "/JavaScript" in root
        auto_action = "/OpenAction" in root or "/AA" in root
        embedded = "/EmbeddedFiles" in names
        encrypted = False
        version = reader.pdf_header
    except InferenceUnavailable:
        raise
    except Exception as exc:
        raise InferenceUnavailable("The PDF structure could not be read safely.") from exc

    checks = []
    def check(name: str, status: str, detail: str, weight: int = 0) -> None:
        checks.append({"check_name": name, "status": status, "detail": detail, "risk_weight": weight})

    check("JavaScript", "Warning" if javascript else "Pass",
          "JavaScript name tree present." if javascript else "No document JavaScript name tree found.", 15 if javascript else 0)
    check("Automatic actions", "Warning" if auto_action else "Pass",
          "Document-level automatic action present." if auto_action else "No document-level automatic action found.", 10 if auto_action else 0)
    check("Embedded files", "Warning" if embedded else "Pass",
          "Embedded file name tree present." if embedded else "No embedded file name tree found.", 10 if embedded else 0)
    signature_score = 0
    signatures = []
    try:
        from pyhanko.pdf_utils.reader import PdfFileReader
        from pyhanko.sign.validation import validate_pdf_signature
        from pyhanko_certvalidator import ValidationContext
        from asn1crypto import pem, x509

        roots = []
        root_file = os.environ.get("PDF_TRUST_ROOTS_PEM")
        if root_file:
            data = Path(root_file).read_bytes()
            roots = [x509.Certificate.load(der) for _, _, der in pem.unarmor(data, multiple=True)]
        context = ValidationContext(trust_roots=roots, allow_fetching=False)
        with path.open("rb") as stream:
            pdf = PdfFileReader(stream, strict=False)
            for sig in pdf.embedded_signatures[:8]:
                try:
                    status = validate_pdf_signature(sig, signer_validation_context=context, skip_diff=False)
                    signatures.append({"intact": bool(status.intact and status.valid), "trusted": bool(status.trusted),
                                       "coverage": getattr(status.coverage, "name", "UNKNOWN")})
                except Exception:
                    signatures.append({"intact": False, "trusted": False, "coverage": "UNKNOWN"})
        if not signatures:
            signature_score = 40
            check("Digital signature", "Warning", "No digital signature was verified.", 40)
        elif any(not s["intact"] for s in signatures):
            signature_score = 60
            check("Digital signature", "Flagged", "At least one signature failed integrity verification.", 60)
        elif any(s["trusted"] and s["coverage"] == "ENTIRE_FILE" for s in signatures):
            check("Digital signature", "Pass", "A trusted signature covers the entire file.")
        else:
            signature_score = 20
            check("Digital signature", "Warning", "Signature integrity passed but full-file trusted coverage was not established.", 20)
    except Exception:
        signature_score = 40
        check("Digital signature", "Warning", "Signature verification could not be completed.", 40)

    face_scores = []
    images_checked = 0
    if inference.ready:
        for page in list(reader.pages)[:12]:
            if images_checked >= 8:
                break
            try:
                keys = list(page.images.keys())
                for key in keys:
                    if images_checked >= 8:
                        break
                    images_checked += 1
                    try:
                        image = page.images[key].image
                        if image is None or image.width * image.height > 33_177_600:
                            continue
                        _, fake = inference.predict(image)
                        face_scores.append(fake)
                    except (InferenceUnavailable, OSError, ValueError):
                        continue
            except Exception:
                continue
    score = max(0, 100 - sum(c["risk_weight"] for c in checks))
    flagged_face = any(s >= inference.decision_threshold for s in face_scores)
    if face_scores:
        check("Embedded faces", "Warning" if flagged_face else "Pass",
              f"{len(face_scores)} face(s) analyzed. Highest manipulation model score {max(face_scores):.2f}. "
              "This check does not affect the document integrity score.")
    risk = "high" if signature_score == 60 else "medium" if any(c["status"] != "Pass" for c in checks) or flagged_face else "low"
    return {"trust_score": score, "score_basis": "PDF integrity screening",
            "prediction": "inconclusive", "risk_level": risk,
            "metadata": {"pdf_details": {"pdf_version": version, "page_count": pages, "is_encrypted": encrypted,
                "has_javascript": javascript, "has_auto_action": auto_action, "has_embedded_files": embedded,
                "has_digital_signature": bool(signatures), "signature_results": signatures},
                "embedded_images_checked": images_checked, "faces_analyzed": len(face_scores),
                "embedded_face_fake_scores": face_scores},
            "explainability": {"is_available": True, "pdf_checks": checks,
                "summary": "Integrity screening subtracts the displayed check weights from 100. It does not establish whether document content is true."},
            "evidence_summary": [f"Inspected PDF structure and signature status across {pages} pages.",
                f"Analyzed {len(face_scores)} detected faces in up to {images_checked} embedded images.",
                "A PDF integrity score is not a deepfake probability. Unsigned documents cannot be authenticated by these checks."]
                + ([f"An embedded face exceeded the model threshold (score {max(face_scores):.2f})."] if flagged_face else [])}
