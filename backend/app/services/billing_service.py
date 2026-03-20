"""
services/billing_service.py
Calculates cost per usage log based on model's pricing unit.
"""
from sqlalchemy.orm import Session
from app.models.usage_log import UsageLog
from app.models.ai_model import AIModel
from app.models.api_key import APIKey
from math import ceil


def calculate_cost(model: AIModel, tokens_in: int, tokens_out: int, audio_seconds: int, request_count: int) -> float:
    """
    Billing logic per reference documents:
    - LLMs: per 1000 tokens (input + output)
    - Transcription: per minute (rounded up)
    - Vision / Image: per request
    - Embedding: per 1000 tokens
    """
    rate = float(model.pricing_rate)
    if model.pricing_unit == "per_token":
        total_tokens = tokens_in + tokens_out
        return (total_tokens / 1000) * rate
    elif model.pricing_unit == "per_minute":
        minutes = ceil(audio_seconds / 60)
        return minutes * rate
    elif model.pricing_unit == "per_request":
        return request_count * rate
    return 0.0


def log_usage(
    db: Session,
    api_key: APIKey,
    model: AIModel,
    tokens_in: int = 0,
    tokens_out: int = 0,
    audio_seconds: int = 0,
    request_count: int = 1,
    latency_ms: int = 0,
    status_code: int = 200,
    error_message: str = None,
):
    """Record a usage event and update key's usage_current."""
    cost = calculate_cost(model, tokens_in, tokens_out, audio_seconds, request_count)

    log = UsageLog(
        api_key_id=api_key.id,
        user_id=api_key.user_id,
        model_id=api_key.model_id,
        tokens_in=tokens_in,
        tokens_out=tokens_out,
        audio_seconds=audio_seconds,
        request_count=request_count,
        cost_usd=cost,
        latency_ms=latency_ms,
        status_code=status_code,
        error_message=error_message,
    )
    db.add(log)

    # Update running total on the key
    api_key.usage_current += 1
    db.commit()
    return log


def get_usage_for_key(db: Session, api_key_id: int):
    return db.query(UsageLog).filter(UsageLog.api_key_id == api_key_id).all()


def get_usage_for_user(db: Session, user_id: int):
    return db.query(UsageLog).filter(UsageLog.user_id == user_id).all()


def get_total_cost_for_user(db: Session, user_id: int) -> float:
    logs = get_usage_for_user(db, user_id)
    return round(sum(float(log.cost_usd) for log in logs), 4)
