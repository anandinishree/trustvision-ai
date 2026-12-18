# TrustVision AI backend (image detection)

Image upload, validation, SHA-256 hashing, asynchronous analysis status and CPU InceptionV3 inference. The API reports `inconclusive` when no trained checkpoint is configured; it never presents random weights as a detector.

## Run on Windows

From this directory, create and activate a Python 3.11 virtual environment, install `requirements.txt`, then run `uvicorn app.main:app --host 0.0.0.0 --port 8000`. Copy `.env.example` to `.env` and set `TRUSTVISION_IMAGE_CHECKPOINT` to a trained two-class InceptionV3 state dict to enable predictions. Keep `TRUSTVISION_DEVICE=cpu` for CPU inference. Dataset access and model weights are not included.

The frontend already points to `http://localhost:8000`. API docs are at `/docs` while the server runs.

## Checks

Run `python -m pytest` from this directory after installing the requirements. Tests cover health/model status and unsupported uploads; no model performance metrics are asserted.

## Train the image detector

Prepare a dataset following `dataset-template/README.md`, including source-grouped train/validation/test splits and the dataset name, version and license. Then run from this directory: `python -m app.ml.image.train <dataset-folder> --output-dir artifacts/image --epochs 5 --batch-size 2`. Add `--imagenet-weights` to initialize transfer learning from official ImageNet weights (downloads weights); use `--fine-tune` only if CPU time and RAM allow it. The held-out test metrics are written to `artifacts/image/evaluation.json`; no metric is claimed until produced by a real run.

Set `TRUSTVISION_IMAGE_CHECKPOINT=./artifacts/image/inceptionv3_image.pt` in `.env` and restart Uvicorn to enable predictions. Checkpoint metadata and evaluation output record the dataset provenance and class mapping. The 0.5 decision threshold is a research baseline and has not been calibrated; predictions are not proof of authenticity.

## Scope and limitations

Image detection only. The dataset itself and trained weights are not included. Video, audio, explainability, persistent database, reports and model calibration are later work. Records currently live in process memory; restarting the service clears the in-memory analysis index. Uploaded originals are kept under the configured upload directory.
