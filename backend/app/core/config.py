from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Travel Portal API"
    environment: str = "development"
    api_v1_prefix: str = "/api"
    database_url: str = (
        "postgresql+asyncpg://postgres:postgres@localhost:5432/travel_portal"
    )
    category_normalization_path: Path = (
        Path(__file__).resolve().parents[3] / "config" / "category_normalization.v1.json"
    )
    secret_key: str = "change-me-in-production-use-a-real-secret-key"
    access_token_expire_minutes: int = 480  # 8 hours
    default_admin_email: str = "admin@ethereal-traveler.com"
    default_admin_password: str = "admin123"
    gcs_bucket_name: str = ""
    gcs_thumbnail_prefix: str = "thumbnails"
    gcs_public_base_url: str = ""
    public_site_url: str = ""
    frontend_dist_path: Path = Path(__file__).resolve().parents[3] / "frontend_dist"
    port: int = 8000
    serve_frontend: bool = True
    log_level: str = "INFO"
    log_json: bool = False
    log_verbose: bool = False

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def normalized_gcs_thumbnail_prefix(self) -> str:
        return self.gcs_thumbnail_prefix.strip("/ ")

    @property
    def frontend_index_path(self) -> Path:
        return self.frontend_dist_path / "index.html"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
