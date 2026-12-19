import hashlib
import hmac
import os
import secrets
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from app.core.config import get_settings


@contextmanager
def connect():
    path = get_settings().database_path
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=20)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode=WAL")
    try:
        with db:
            yield db
    finally:
        db.close()


def initialize() -> None:
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL, full_name TEXT NOT NULL,
            contact_email TEXT NOT NULL, institution TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'Digital Media Forensics Investigator',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS analyses (
            analysis_id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            record_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS login_attempts (
            key TEXT NOT NULL, attempted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS login_attempts_key_time ON login_attempts(key, attempted_at);
        """)
        if os.getenv("TRUSTVISION_SEED_TEST_USER", "true").lower() == "true":
            db.execute("""INSERT OR IGNORE INTO users
                (id, username, password_hash, full_name, contact_email, institution)
                VALUES ('test-user', 'tester', ?, 'Test Researcher', 'tester@example.test', 'Local Testing')""",
                (hash_password(os.getenv("TRUSTVISION_TEST_PASSWORD", "TrustVision123!")),))


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 240_000)
    return f"pbkdf2_sha256${salt.hex()}${key.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, salt_hex, expected = encoded.split("$", 2)
        if algorithm != "pbkdf2_sha256":
            return False
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 240_000)
        return hmac.compare_digest(actual.hex(), expected)
    except (ValueError, TypeError):
        return False


def login_allowed(key: str) -> bool:
    with connect() as db:
        db.execute("DELETE FROM login_attempts WHERE attempted_at <= datetime('now', '-5 minutes')")
        count = db.execute("SELECT COUNT(*) FROM login_attempts WHERE key=?", (key,)).fetchone()[0]
    return count < 8


def record_login_attempt(key: str, success: bool) -> None:
    with connect() as db:
        if success:
            db.execute("DELETE FROM login_attempts WHERE key=?", (key,))
        else:
            db.execute("INSERT INTO login_attempts(key) VALUES (?)", (key,))


def create_session(user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    with connect() as db:
        db.execute("INSERT INTO sessions(token_hash, user_id) VALUES (?, ?)", (hashlib.sha256(token.encode()).hexdigest(), user_id))
    return token


def get_user_for_token(token: str) -> dict | None:
    digest = hashlib.sha256(token.encode()).hexdigest()
    with connect() as db:
        row = db.execute("SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.created_at > datetime('now', '-7 days')", (digest,)).fetchone()
    return dict(row) if row else None


def save_analysis(user_id: str, analysis_id: str, record_json: str) -> None:
    with connect() as db:
        db.execute("INSERT INTO analyses(analysis_id,user_id,record_json) VALUES(?,?,?) ON CONFLICT(analysis_id) DO UPDATE SET record_json=excluded.record_json", (analysis_id, user_id, record_json))


def update_analysis(user_id: str, analysis_id: str, record_json: str) -> None:
    with connect() as db:
        db.execute("UPDATE analyses SET record_json=? WHERE user_id=? AND analysis_id=?", (record_json, user_id, analysis_id))


def list_analyses(user_id: str, limit: int) -> list[str]:
    with connect() as db:
        rows = db.execute("SELECT record_json FROM analyses WHERE user_id=? ORDER BY created_at DESC LIMIT ?", (user_id, limit)).fetchall()
    return [row[0] for row in rows]


def read_analysis(user_id: str, analysis_id: str) -> str | None:
    with connect() as db:
        row = db.execute("SELECT record_json FROM analyses WHERE user_id=? AND analysis_id=?", (user_id, analysis_id)).fetchone()
    return row[0] if row else None


def delete_analysis(user_id: str, analysis_id: str) -> bool:
    with connect() as db:
        cursor = db.execute("DELETE FROM analyses WHERE user_id=? AND analysis_id=?", (user_id, analysis_id))
    return cursor.rowcount > 0


def update_user_profile(user_id: str, full_name: str, contact_email: str, institution: str, role: str) -> dict:
    with connect() as db:
        db.execute("UPDATE users SET full_name=?,contact_email=?,institution=?,role=? WHERE id=?", (full_name, contact_email, institution, role, user_id))
        return dict(db.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone())
