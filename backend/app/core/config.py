from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    upload_dir: Path = Field(default=Path("./data/uploads"), validation_alias="TRUSTVISION_UPLOAD_DIR")
    database_path: Path = Path("./data/trustvision.sqlite3")
    image_checkpoint: Path | None = Path("./models/efficientnetb2_image.pt")
    max_upload_bytes: int = 50 * 1024 * 1024
    cors_origins: str = "http://localhost:3000"
    device: str = "cpu"

    model_config = SettingsConfigDict(env_prefix="TRUSTVISION_", env_file=".env", extra="ignore", env_ignore_empty=True)

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
