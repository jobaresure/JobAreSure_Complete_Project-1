import os

try:
    from pydantic_settings import BaseSettings
    class Settings(BaseSettings):
        DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./jobaresure.db")
        SECRET_KEY: str = os.getenv("SECRET_KEY", "your-super-secret-jwt-key-change-in-production-min-32-chars")
        ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
        ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
        UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
        MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "10"))
        CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")
        ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@jobaresure.com")
        ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "Admin@123")

        class Config:
            env_file = ".env"

    settings = Settings()

except Exception:
    try:
        from pydantic import BaseSettings
        class Settings(BaseSettings):
            DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./jobaresure.db")
            SECRET_KEY: str = os.getenv("SECRET_KEY", "your-super-secret-jwt-key-change-in-production-min-32-chars")
            ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
            ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
            UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
            MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "10"))
            CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")
            ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@jobaresure.com")
            ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "Admin@123")

        settings = Settings()
    except Exception:
        class Settings:
            DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./jobaresure.db")
            SECRET_KEY = os.getenv("SECRET_KEY", "your-super-secret-jwt-key-change-in-production-min-32-chars")
            ALGORITHM = os.getenv("ALGORITHM", "HS256")
            ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
            UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
            MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "10"))
            CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")
            ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@jobaresure.com")
            ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Admin@123")

        settings = Settings()
