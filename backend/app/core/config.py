from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # App
    APP_NAME: str = "OpenPrism"
    DEBUG: bool = False
    SECRET_KEY: str = "your-secret-key-change-in-production"
    
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://openprism:openprism@localhost:5432/openprism"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    # JWT
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # AI
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    AI_MODEL: str = "gpt-4o"
    AI_MODEL_VISION: str = "gpt-4o"
    
    # S3 Storage
    S3_ENDPOINT: str = "http://localhost:9000"
    S3_ACCESS_KEY: str = "minioadmin"
    S3_SECRET_KEY: str = "minioadmin"
    S3_BUCKET: str = "openprism"
    S3_REGION: str = "us-east-1"
    S3_FORCE_PATH_STYLE: bool = True
    S3_PRESIGNED_EXPIRE_SECONDS: int = 900

    # Upload limits
    MAX_UPLOAD_SIZE_MB: int = 20
    ALLOWED_BINARY_MIME: List[str] = [
        "image/png",
        "image/jpeg",
        "image/gif",
        "application/pdf",
    ]
    
    # LaTeX
    LATEX_COMPILER: str = "pdflatex"
    LATEX_TIMEOUT: int = 60
    LATEX_NO_SHELL_ESCAPE: bool = True
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
