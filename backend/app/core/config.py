import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent
DEFAULT_DEV_SECRET = "sentinelops-local-dev-signing-key-change-in-production-9f8e7d6c5b4a"


class Settings(BaseSettings):
    PROJECT_NAME: str = "SentinelOps"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"

    # Optional persistent directory (e.g. /var/data on Render Disk)
    DATA_DIR: str | None = None

    @property
    def _resolved_data_dir(self) -> Path:
        base = Path(self.DATA_DIR) if self.DATA_DIR else BACKEND_DIR
        base.mkdir(parents=True, exist_ok=True)
        return base

    # Database
    SQLITE_DB_PATH: str = "sqlite.db"

    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        db_path = Path(self.SQLITE_DB_PATH)
        if not db_path.is_absolute():
            db_path = self._resolved_data_dir / db_path
        return f"sqlite+aiosqlite:///{db_path.as_posix()}"

    # Vector Index
    VECTOR_INDEX_FILE: str = "vector_index.json"

    @property
    def VECTOR_INDEX_PATH(self) -> str:
        idx_path = Path(self.VECTOR_INDEX_FILE)
        if not idx_path.is_absolute():
            idx_path = self._resolved_data_dir / idx_path
        return str(idx_path)

    # CORS
    CORS_ORIGINS: str = (
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:3001,http://127.0.0.1:3001,"
        "http://localhost:3010,http://127.0.0.1:3010"
    )
    ALLOW_VERCEL_PREVIEWS: bool = False

    @property
    def CORS_ORIGINS_LIST(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # LLM Providers (Gemini primary, Groq optional fallback)
    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-2.5-flash"
    GROQ_API_KEY: str | None = None

    # Security
    SECRET_KEY: str = DEFAULT_DEV_SECRET
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8

    # Optional Demo Seeding
    SEED_DEMO: bool = True
    DEMO_EMAIL: str = "ops@sentinelops.io"
    DEMO_PASSWORD: str = "SentinelOps!2026"

    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_DIR / ".env"), str(PROJECT_ROOT / ".env")),
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()

if settings.ENVIRONMENT.lower() == "production" and settings.SECRET_KEY == DEFAULT_DEV_SECRET:
    if not os.getenv("ALLOW_DEFAULT_SECRET"):
        raise RuntimeError(
            "Refusing to start in production with default SECRET_KEY. Set SECRET_KEY in environment."
        )
