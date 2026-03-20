"""schemas/usage_log.py — Pydantic models for usage/billing views."""
from pydantic import BaseModel
from datetime import datetime


class UsageLogOut(BaseModel):
    id: int
    api_key_id: int
    model_id: int
    tokens_in: int
    tokens_out: int
    audio_seconds: int
    request_count: int
    cost_usd: float
    latency_ms: int | None
    status_code: int
    timestamp: datetime

    model_config = {"from_attributes": True}
