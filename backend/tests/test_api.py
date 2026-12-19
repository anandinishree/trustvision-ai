from fastapi.testclient import TestClient
import csv
import json
from pathlib import Path

import pytest

from app.main import app
from app.ml.image.train import load_manifest


def test_health_and_model_status_are_explicit():
    with TestClient(app) as client:
        health = client.get("/api/v1/health")
        models = client.get("/api/v1/models")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"
    assert models.status_code == 200
    assert models.json()[0]["name"] in {"InceptionV3", "MobileNetV3Small", "EfficientNetB2", "Image detector"}
    assert models.json()[0]["status"] in {"ready", "checkpoint_required"}


def test_rejects_unsupported_image_extension(tmp_path, monkeypatch):
    from app import main
    monkeypatch.setattr(main.settings, "database_path", tmp_path / "test.sqlite3")
    monkeypatch.setenv("TRUSTVISION_SEED_TEST_USER", "false")
    with TestClient(app) as client:
        unauthenticated = client.post("/api/v1/analyses", files={"file": ("payload.txt", b"not an image", "text/plain")})
        assert unauthenticated.status_code == 401
        registration = client.post("/api/v1/auth/register", json={"username": "extension_test", "password": "TestPassword123!"})
        headers = {"Authorization": "Bearer " + registration.json()["token"]}
        response = client.post("/api/v1/analyses", headers=headers, files={"file": ("payload.txt", b"not an image", "text/plain")})
    assert response.status_code == 415


def test_manifest_rejects_source_leakage(tmp_path: Path):
    (tmp_path / "dataset.json").write_text(json.dumps({"name": "test", "version": "1", "license": "test-only"}))
    rows = [
        {"path": "a.jpg", "label": "real", "source_id": "same-source", "split": "train"},
        {"path": "b.jpg", "label": "fake", "source_id": "same-source", "split": "test"},
    ]
    for row in rows:
        (tmp_path / row["path"]).write_bytes(b"fixture")
    with (tmp_path / "manifest.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=["path", "label", "source_id", "split"])
        writer.writeheader()
        writer.writerows(rows)
    with pytest.raises(ValueError, match="multiple splits"):
        load_manifest(tmp_path)
