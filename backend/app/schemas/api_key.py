"""schemas/api_key.py — Pydantic models for API Key management."""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class APIKeyCreate(BaseModel):
    model_id: int
    name: Optional[str] = None
    usage_limit: Optional[int] = None  # NULL = unlimited


class APIKeyOut(BaseModel):
    id: int
    model_id: int
    name: Optional[str]
    key_prefix: str        # Only prefix visible after creation
    usage_limit: Optional[int]
    usage_current: int
    is_active: bool
    created_at: datetime
    last_used_at: Optional[datetime]

    model_config = {"from_attributes": True}


class APIKeyCreatedResponse(APIKeyOut):
    """Returned ONCE on creation — includes the raw key."""
    raw_key: str
