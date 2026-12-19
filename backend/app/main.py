from contextlib import asynccontextmanager
from datetime import datetime, timezone
import uuid

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import json
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.ml.image.inference import ImageInference
from app.services.analysis import AnalysisService
from app.services import database

settings = get_settings()
inference = ImageInference(settings.image_checkpoint, settings.device)
service = AnalysisService(settings, inference)


@asynccontextmanager
async def lifespan(_: FastAPI):
    database.initialize()
    yield


app = FastAPI(title="TrustVision AI API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.allowed_origins, allow_credentials=False, allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["*"])


class RegisterInput(BaseModel):
    username: str = Field(min_length=3, max_length=24, pattern=r"^[a-zA-Z0-9._-]+$")
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(default="", max_length=120)
    contact_email: str = Field(default="", max_length=254)
    institution: str = Field(default="", max_length=160)
    role: str = Field(default="Digital Media Forensics Investigator", max_length=100)


class LoginInput(BaseModel):
    username: str = Field(max_length=24)
    password: str = Field(max_length=128)


class ProfileInput(BaseModel):
    full_name: str = Field(min_length=1, max_length=120)
    contact_email: str = Field(default="", max_length=254)
    institution: str = Field(default="", max_length=160)
    role: str = Field(default="Digital Media Forensics Investigator", max_length=100)


def user_payload(user: dict) -> dict:
    return {"userId": user["id"], "username": user["username"], "fullName": user["full_name"], "email": user["contact_email"], "institution": user["institution"], "role": user["role"]}


def current_user(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Please sign in.")
    user = database.get_user_for_token(authorization[7:].strip())
    if not user:
        raise HTTPException(401, "Session expired. Please sign in again.")
    return user


@app.post("/api/v1/auth/register")
async def register(payload: RegisterInput):
    user_id = str(uuid.uuid4())
    with database.connect() as db:
        try:
            db.execute("INSERT INTO users(id,username,password_hash,full_name,contact_email,institution,role) VALUES(?,?,?,?,?,?,?)", (user_id, payload.username.strip().lower(), database.hash_password(payload.password), payload.full_name.strip() or payload.username.strip(), payload.contact_email.strip().lower(), payload.institution.strip(), payload.role.strip()))
        except Exception as exc:
            if "UNIQUE constraint failed" in str(exc):
                raise HTTPException(409, "That username is already taken.") from exc
            raise
    with database.connect() as db:
        user = dict(db.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone())
    token = database.create_session(user_id)
    return {"token": token, "user": user_payload(user)}


@app.post("/api/v1/auth/login")
async def login(payload: LoginInput, request: Request):
    import hashlib
    client = request.client.host if request.client else "unknown"
    attempt_key = hashlib.sha256(f"{client}:{payload.username.strip().lower()}".encode()).hexdigest()
    if not database.login_allowed(attempt_key):
        raise HTTPException(429, "Too many sign-in attempts. Please try again in 5 minutes.")
    with database.connect() as db:
        row = db.execute("SELECT * FROM users WHERE username=? COLLATE NOCASE", (payload.username.strip(),)).fetchone()
    if not row or not database.verify_password(payload.password, row["password_hash"]):
        database.record_login_attempt(attempt_key, False)
        raise HTTPException(401, "Invalid username or password.")
    database.record_login_attempt(attempt_key, True)
    user = dict(row)
    token = database.create_session(user["id"])
    return {"token": token, "user": user_payload(user)}


@app.get("/api/v1/auth/me")
async def me(user: dict = Depends(current_user)):
    return user_payload(user)


@app.put("/api/v1/auth/me")
async def update_me(payload: ProfileInput, user: dict = Depends(current_user)):
    updated = database.update_user_profile(user["id"], payload.full_name.strip(), payload.contact_email.strip().lower(), payload.institution.strip(), payload.role.strip())
    return user_payload(updated)


@app.post("/api/v1/auth/logout")
async def logout(authorization: str | None = Header(default=None)):
    if authorization and authorization.lower().startswith("bearer "):
        import hashlib
        with database.connect() as db:
            db.execute("DELETE FROM sessions WHERE token_hash=?", (hashlib.sha256(authorization[7:].strip().encode()).hexdigest(),))
    return {"ok": True}


@app.get("/api/v1/health")
async def health() -> dict[str, object]:
    return {"status": "healthy", "version": app.version, "models_loaded": inference.ready, "timestamp": datetime.now(timezone.utc).isoformat()}


@app.post("/api/v1/analyses")
async def create_analysis(file: UploadFile = File(...), media_type: str | None = Form(default=None), user: dict = Depends(current_user)):
    record = await service.create(file, media_type, user["id"])
    database.save_analysis(user["id"], record.analysis_id, record.model_dump_json())
    return record


@app.get("/api/v1/analyses")
async def list_analyses(limit: int = Query(default=50, ge=1, le=200), user: dict = Depends(current_user)):
    records = [json.loads(record) for record in database.list_analyses(user["id"], limit)]
    return [await resolve_analysis(user["id"], record) if record.get("status") in {"queued", "processing"} else record for record in records]


async def resolve_analysis(user_id: str, saved: dict):
    analysis_id = saved["analysis_id"]
    try:
        latest = await service.get(analysis_id)
        database.update_analysis(user_id, analysis_id, latest.model_dump_json())
        return latest
    except HTTPException as exc:
        if exc.status_code != 404:
            raise
    if saved.get("status") in {"queued", "processing"}:
        saved.update(status="failed", error="Analysis was interrupted by a server restart. Please submit the file again.", analyzed_at=datetime.now(timezone.utc).isoformat())
        database.update_analysis(user_id, analysis_id, json.dumps(saved))
    return saved


@app.get("/api/v1/analyses/{analysis_id}")
async def get_analysis(analysis_id: str, user: dict = Depends(current_user)):
    record = database.read_analysis(user["id"], analysis_id)
    if record is None:
        raise HTTPException(404, "Analysis not found.")
    return await resolve_analysis(user["id"], json.loads(record))


@app.delete("/api/v1/analyses/{analysis_id}")
async def delete_analysis(analysis_id: str, user: dict = Depends(current_user)):
    if not database.delete_analysis(user["id"], analysis_id):
        raise HTTPException(404, "Analysis not found.")
    return {"ok": True}


@app.get("/api/v1/models")
async def list_models() -> list[dict[str, object]]:
    return [{"name": inference.name, "task": "image real/fake classification", "loaded": inference.ready, "checkpoint_configured": inference.checkpoint is not None, "status": "ready" if inference.ready else "checkpoint_required", "class_mapping": {"real": 0, "fake": 1}}]


web_dist = Path(__file__).resolve().parents[2] / "dist"
if web_dist.exists():
    assets_dir = web_dist / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="web-assets")

    @app.get("/{frontend_path:path}", include_in_schema=False)
    async def serve_frontend(frontend_path: str):
        requested = (web_dist / frontend_path).resolve()
        if requested.is_relative_to(web_dist.resolve()) and requested.is_file():
            return FileResponse(requested)
        return FileResponse(web_dist / "index.html")
