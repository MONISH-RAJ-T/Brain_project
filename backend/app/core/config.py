from pydantic_settings import BaseSettings
from typing import List, Optional, Union
from pydantic import validator


class Settings(BaseSettings):
    # --- App ---
    PROJECT_NAME: str = "Brain AI Gateway"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = True

    # --- Hardcoded Admin ---
    FIRST_ADMIN_EMAIL: str = "admin@gmail.com"
    FIRST_ADMIN_PASSWORD: str = "admin@123"

    # --- Security ---
    SECRET_KEY: str = "supersecretkey-change-this"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # --- CORS: use plain str, NOT AnyHttpUrl ---
    # Pydantic v2's AnyHttpUrl appends a trailing slash to localhost URLs,
    # which breaks FastAPI's CORS origin matching.
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000"]

    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            # Strip JSON brackets if passed as JSON array string
            v = v.strip().lstrip("[").rstrip("]")
            return [i.strip().strip('"').strip("'") for i in v.split(",") if i.strip()]
        return v

    # --- PostgreSQL ---
    POSTGRES_SERVER: str = "db"
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "brain_db"
    SQLALCHEMY_DATABASE_URI: Optional[str] = None

    @validator("SQLALCHEMY_DATABASE_URI", pre=True, always=True)
    def assemble_db_connection(cls, v: Optional[str], values: dict) -> str:
        if isinstance(v, str) and v:
            return v
        return (
            f"postgresql://{values.get('POSTGRES_USER')}:"
            f"{values.get('POSTGRES_PASSWORD')}@"
            f"{values.get('POSTGRES_SERVER')}/"
            f"{values.get('POSTGRES_DB')}"
        )

    class Config:
        case_sensitive = True
        env_file = ".env"


settings = Settings()
