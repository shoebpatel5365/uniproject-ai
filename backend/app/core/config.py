import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "UniProject AI"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = "development"

    # ──────────────────────────────────────────────────────────
    # Database (Supabase PostgreSQL via asyncpg)
    # Format: postgresql+asyncpg://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres
    # ──────────────────────────────────────────────────────────
    DATABASE_URL: str = "sqlite+aiosqlite:///./uniproject.db"

    # ──────────────────────────────────────────────────────────
    # Supabase (for file storage bucket)
    # ──────────────────────────────────────────────────────────
    SUPABASE_URL: str = ""           # https://xxxx.supabase.co
    SUPABASE_SERVICE_KEY: str = ""   # service_role key (NOT anon)
    SUPABASE_BUCKET: str = "project-documents"

    # ──────────────────────────────────────────────────────────
    # JWT Authentication
    # ──────────────────────────────────────────────────────────
    JWT_SECRET: str = "super_secret_jwt_signing_key_change_in_production_min_32_bytes_12345"
    JWT_REFRESH_SECRET: str = "super_secret_jwt_refresh_key_change_in_production_min_32_bytes_67890"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ──────────────────────────────────────────────────────────
    # CORS
    # ──────────────────────────────────────────────────────────
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # ──────────────────────────────────────────────────────────
    # Local fallback file storage (used if Supabase not configured)
    # ──────────────────────────────────────────────────────────
    STORAGE_DIR: str = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        "storage_uploads"
    )
    MAX_FILE_SIZE_MB: int = 25

    # ──────────────────────────────────────────────────────────
    # AI Engine (Gemini / OpenAI)
    # ──────────────────────────────────────────────────────────
    AI_PROVIDER: str = "gemini"
    AI_API_KEY: str = ""
    AI_MODEL_NAME: str = "gemini-3.5-flash-lite"

    # ──────────────────────────────────────────────────────────
    # SMTP Email (optional, for proposal notifications)
    # ──────────────────────────────────────────────────────────
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    FROM_EMAIL: str = "noreply@uniproject.edu"

    # ──────────────────────────────────────────────────────────
    # GitHub OAuth (optional)
    # ──────────────────────────────────────────────────────────
    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

settings = Settings()
