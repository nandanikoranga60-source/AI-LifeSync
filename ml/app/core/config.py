"""Service configuration loaded from environment (.env supported)."""
from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ml_api_key: str = "change-me-ml"
    hf_token: str | None = None
    model_dir: str = "models/artifacts"
    # Relative paths resolve against the ml/ project root.
    random_forest_path: str = "models/random_forest.pkl"
    log_level: str = "info"


settings = Settings()
