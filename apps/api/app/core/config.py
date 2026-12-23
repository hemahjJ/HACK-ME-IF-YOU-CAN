"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Hack Me If You Can API"
    app_env: str = Field(default="development")
    database_url: str = Field(default="sqlite:///./hackme.db")
    jwt_secret_key: str = Field(default="dev-only-insecure-secret-change-me")
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 120
    lab_controller_url: str = "http://127.0.0.1:8010"
    lab_controller_secret: str = Field(default="dev-only-controller-secret-change-me")
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def validate_production_secrets(self) -> None:
        if self.app_env == "production":
            if "dev-only" in self.jwt_secret_key or len(self.jwt_secret_key) < 32:
                raise RuntimeError("Unsafe JWT_SECRET_KEY in production")
            if "dev-only" in self.lab_controller_secret or len(self.lab_controller_secret) < 24:
                raise RuntimeError("Unsafe LAB_CONTROLLER_SECRET in production")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.validate_production_secrets()
    return settings
