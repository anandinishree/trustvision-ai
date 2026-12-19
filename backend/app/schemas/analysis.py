from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class AnalysisResponse(BaseModel):
    analysis_id: str
    media_type: Literal["image", "video", "pdf"] = "image"
    status: Literal["queued", "processing", "completed", "failed"]
    prediction: Literal["real", "fake", "inconclusive"] = "inconclusive"
    real_probability: float | None = None
    fake_probability: float | None = None
    trust_score: float | None = None
    score_basis: str | None = None
    risk_level: Literal["low", "medium", "high", "inconclusive"] = "inconclusive"
    model_name: str = "Image detector"
    pipeline_version: str = "phase-1"
    created_at: datetime
    analyzed_at: datetime | None = None
    processing_time_ms: int | None = None
    sha256_hash: str
    metadata: dict[str, object]
    evidence_summary: list[str] = Field(default_factory=list)
    explainability: dict[str, object] = Field(default_factory=lambda: {"is_available": False})
    error: str | None = None
