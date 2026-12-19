# TrustVision AI backend

The FastAPI service handles username authentication, SQLite analysis history, file validation and SHA-256 hashing. Image inference uses a face-trained classifier when its checkpoint is present. Video and PDF uploads are validated and hashed, with detection marked inconclusive.

## Local setup

Use Python 3.11 and install `requirements.txt` in a virtual environment. Start the API from this directory with `uvicorn app.main:app --host 0.0.0.0 --port 8000`. The default image checkpoint is `models/efficientnetb2_image.pt`. Set `TRUSTVISION_IMAGE_CHECKPOINT` to use another compatible checkpoint. The API reports model readiness at `/api/v1/health` and `/api/v1/models`.

## Image model

The detector uses EfficientNet-B2 and selects the largest frontal face found by OpenCV. Images without a detected face return an inconclusive result. The checkpoint produces model scores, which are not proof of authenticity. Scores and accuracy can change with compression, new generators and different face crops.

See `models/MODEL_CARD.md` for training provenance, evaluation and usage limits. The included sample manifest records source video IDs and split assignments. The training script rejects source IDs shared across splits. The sample is for research use and its source terms apply.

## Reproduce training

Download the `data/*.parquet` files from `terrich1/ff-images-dataset` at revision `b6a8a254ef6878447722b1332ec7b255e365b1e1`. Install `pyarrow` for preparation and run `python tools/prepare_faceforensics.py <parquet-data-directory> <sample-directory>`.

Download `pytorch_model.bin` from `ThinothW/DFDS-EfficientNet-B2-Deepfake-Detection-Engine` at revision `5cb13098490e04820f01d4831f61ea9d7b2a70d9`. From this directory run `python -m app.ml.image.train_efficient <sample-directory> --pretrained <pytorch_model.bin> --output <output-directory> --epochs 2 --batch-size 16 --threads 6`.

Then run `python -m app.ml.image.calibrate_efficient <sample-directory> <output-directory>/efficientnetb2_image.pt`. This chooses the decision threshold using detected faces in the validation split and reports held-out test results with face-detection coverage.

A smaller MobileNet transfer-learning experiment is available through `app.ml.image.train_mobile`. The older Inception training entry point remains available through `app.ml.image.train`.

## Deployment

The Docker image includes the checkpoint under `backend/models`. The Render service uses the same application and serves the built frontend. SQLite and uploaded files on an ephemeral filesystem can be lost on restart. Use persistent storage for durable history.
