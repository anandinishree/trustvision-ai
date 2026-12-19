# TrustVision AI

TrustVision is a web app for image-forensics research. The React app talks to a FastAPI service. Login accounts and per-user analysis records are stored in SQLite; uploaded files are kept on the configured upload path.

## Run locally

1. Install Node.js 22+, pnpm, and Python 3.11.
2. Install frontend dependencies from the project root with `pnpm install`.
3. Install `backend/requirements.txt` in a Python virtual environment.
4. Start the API from `backend` with `uvicorn app.main:app --host 0.0.0.0 --port 8000`.
5. Start the frontend from the project root with `pnpm dev`.
6. Open `http://localhost:3000/`.

The API creates `backend/data/trustvision.sqlite3` automatically. A local test account is seeded by default: username `tester`, password `TrustVision123!`. Create another account from the sign-up page to test duplicate contact emails. Set `TRUSTVISION_SEED_TEST_USER=false` to disable the seeded account.

## Deploy on Render

The included [render.yaml](render.yaml) and [Dockerfile](Dockerfile) deploy the frontend and API as one service. Connect this repository in Render as a Blueprint and create the service from the blueprint. The blueprint uses a free web service and disables the seeded test account on the public service. Create an account through the website to try it.

Render's free web services have ephemeral filesystems, so SQLite data and uploads are reset on restarts or deploys. Persistent SQLite requires a paid web service with a disk and paths configured under its mount point. See [Render persistent disks](https://render.com/docs/disks) and [Render free service limitations](https://render.com/docs/free). The service URL appears in the Render dashboard after the first successful deploy.

## Authentication and analysis behavior

- Usernames are unique; contact emails may repeat.
- Passwords are stored as salted PBKDF2 hashes. API sessions use opaque bearer tokens stored as token hashes.
- Analysis records are scoped to the authenticated user in SQLite.
- Image uploads are persisted under the configured upload directory.
- No sample analysis rows are inserted. The local test account is the only seeded row.
- The included EfficientNet-B2 checkpoint analyzes frontal faces in images. Images without a detected face, video and PDF return inconclusive detection results.
- See the [model card](backend/models/MODEL_CARD.md) for measured accuracy, training provenance, research-use terms and limitations.
- The current username login has no email verification or password recovery. Treat this deployment as an academic test app, not a production account system.
