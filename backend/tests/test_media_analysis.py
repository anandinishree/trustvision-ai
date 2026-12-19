import time
from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from pypdf import PdfWriter

from app.ml.image.inference import InferenceUnavailable
from app.services.media_analysis import analyze_pdf, analyze_video, classify_face


class StubInference:
    ready = True
    name = "Test model"
    decision_threshold = 0.78

    def predict(self, image):
        return 0.1, 0.9


def make_pdf(path: Path, active=False):
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    if active:
        writer.add_js("app.alert('test')")
        writer.add_attachment("test.txt", b"test")
    with path.open("wb") as stream:
        writer.write(stream)


def make_video(path: Path):
    writer = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"mp4v"), 10, (160, 160))
    assert writer.isOpened()
    for _ in range(20):
        writer.write(np.full((160, 160, 3), 120, dtype=np.uint8))
    writer.release()


def test_video_sampling_and_abstention(tmp_path):
    path = tmp_path / "clip.mp4"
    make_video(path)
    result = analyze_video(path, StubInference())
    assert result["prediction"] == "fake"
    assert result["trust_score"] == 10
    assert len(result["explainability"]["video_frames"]) == 12
    assert classify_face(0.65, 0.78) == ("inconclusive", "medium")

    class NoFace(StubInference):
        def predict(self, image):
            raise InferenceUnavailable("No face")

    with pytest.raises(InferenceUnavailable, match="Too few"):
        analyze_video(path, NoFace())


def test_pdf_checks_are_separate_from_authenticity(tmp_path):
    path = tmp_path / "document.pdf"
    make_pdf(path, active=True)
    result = analyze_pdf(path, StubInference())
    checks = {c["check_name"]: c for c in result["explainability"]["pdf_checks"]}
    assert checks["JavaScript"]["status"] == "Warning"
    assert checks["Embedded files"]["status"] == "Warning"
    assert checks["Digital signature"]["status"] == "Warning"
    assert result["trust_score"] == 35
    assert result["prediction"] == "inconclusive"
    assert "fake_probability" not in result


def test_pdf_signature_verification(tmp_path, monkeypatch):
    from datetime import datetime, timedelta, timezone
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.x509.oid import NameOID
    from pyhanko.pdf_utils.incremental_writer import IncrementalPdfFileWriter
    from pyhanko.sign import fields, signers

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Test signing root")])
    now = datetime.now(timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
        .serial_number(x509.random_serial_number()).not_valid_before(now - timedelta(days=1))
        .not_valid_after(now + timedelta(days=1))
        .add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True)
        .add_extension(x509.KeyUsage(digital_signature=True, content_commitment=True, key_encipherment=False,
            data_encipherment=False, key_agreement=False, key_cert_sign=True, crl_sign=True,
            encipher_only=False, decipher_only=False), critical=True).sign(key, hashes.SHA256()))
    key_path, cert_path = tmp_path / "key.pem", tmp_path / "cert.pem"
    key_path.write_bytes(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    cert_path.write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    signer = signers.SimpleSigner.load(str(key_path), str(cert_path))
    source, signed = tmp_path / "source.pdf", tmp_path / "signed.pdf"
    make_pdf(source)
    with source.open("rb") as inp, signed.open("wb") as out:
        signers.sign_pdf(IncrementalPdfFileWriter(inp), signers.PdfSignatureMetadata(field_name="Signature1"),
                         signer=signer, output=out, new_field_spec=fields.SigFieldSpec("Signature1"))
    monkeypatch.delenv("PDF_TRUST_ROOTS_PEM", raising=False)
    untrusted = analyze_pdf(signed, StubInference())
    assert untrusted["metadata"]["pdf_details"]["signature_results"][0]["intact"]
    assert not untrusted["metadata"]["pdf_details"]["signature_results"][0]["trusted"]
    monkeypatch.setenv("PDF_TRUST_ROOTS_PEM", str(cert_path))
    trusted = analyze_pdf(signed, StubInference())
    assert trusted["metadata"]["pdf_details"]["signature_results"][0]["trusted"]
    assert trusted["trust_score"] == 100


def test_authenticated_uploads_persist_all_formats(tmp_path, monkeypatch):
    from app import main
    from app.services import database
    monkeypatch.setattr(main.settings, "database_path", tmp_path / "test.sqlite3")
    monkeypatch.setattr(main.settings, "upload_dir", tmp_path / "uploads")
    monkeypatch.setattr(main.service, "inference", StubInference())
    monkeypatch.setenv("TRUSTVISION_SEED_TEST_USER", "false")
    image = tmp_path / "face.png"
    Image.new("RGB", (160, 160)).save(image)
    video = tmp_path / "clip.mp4"
    make_video(video)
    pdf = tmp_path / "document.pdf"
    make_pdf(pdf)
    with TestClient(main.app) as client:
        registration = client.post("/api/v1/auth/register", json={"username": "media_test", "password": "TestPassword123!"})
        assert registration.status_code == 200
        headers = {"Authorization": "Bearer " + registration.json()["token"]}
        for path, kind in [(image, "image"), (video, "video"), (pdf, "pdf")]:
            with path.open("rb") as stream:
                upload = client.post("/api/v1/analyses", headers=headers, data={"media_type": kind}, files={"file": (path.name, stream)})
            assert upload.status_code == 200
            analysis_id = upload.json()["analysis_id"]
            for _ in range(200):
                response = client.get(f"/api/v1/analyses/{analysis_id}", headers=headers).json()
                if response["status"] in {"completed", "failed"}:
                    break
                time.sleep(0.05)
            assert response["status"] == "completed", response
            assert response["trust_score"] is not None, response
            assert response["score_basis"]
            assert database.read_analysis(registration.json()["user"]["userId"], analysis_id)
