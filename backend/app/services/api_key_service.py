"""
services/api_key_service.py
Business logic for generating and managing API keys.
Key design: one key per user per model.
"""
import hashlib
import secrets
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.api_key import APIKey
from app.models.ai_model import AIModel
from app.schemas.api_key import APIKeyCreate


def _generate_key_pair(model_name: str) -> tuple[str, str, str]:
    """Return (raw_key, hashed_key, prefix). Raw key shown to user ONCE only."""
    random_part = secrets.token_urlsafe(32)
    prefix = model_name[:8].lower().replace("-", "").replace(" ", "")
    raw_key = f"brain_{prefix}_{random_part}"
    key_prefix = raw_key[:20] + "..."
    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()
    return raw_key, hashed_key, key_prefix


def create_api_key(db: Session, user_id: int, key_in: APIKeyCreate):
    # Check model exists and is active
    model = db.query(AIModel).filter(AIModel.id == key_in.model_id, AIModel.status == "active").first()
    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found or not yet active."
        )
    # Enforce: one key per user per model
    existing = db.query(APIKey).filter(
        APIKey.user_id == user_id,
        APIKey.model_id == key_in.model_id,
        APIKey.is_active == True
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active key for this model."
        )

    raw_key, hashed_key, key_prefix = _generate_key_pair(model.name)

    api_key = APIKey(
        user_id=user_id,
        model_id=key_in.model_id,
        name=key_in.name,
        key_hash=hashed_key,
        key_prefix=key_prefix,
        usage_limit=key_in.usage_limit,
    )
    db.add(api_key)
    db.commit()
    db.refresh(api_key)

    return api_key, raw_key  # Return both so the endpoint can include raw_key once


def get_keys_for_user(db: Session, user_id: int):
    return db.query(APIKey).filter(APIKey.user_id == user_id).all()


def get_all_keys(db: Session, skip: int = 0, limit: int = 100):
    return db.query(APIKey).offset(skip).limit(limit).all()


def revoke_key(db: Session, key_id: int, user_id: int, is_admin: bool = False):
    query = db.query(APIKey).filter(APIKey.id == key_id)
    if not is_admin:
        query = query.filter(APIKey.user_id == user_id)
    key = query.first()
    if not key:
        raise HTTPException(status_code=404, detail="API key not found")
    key.is_active = False
    db.commit()


def validate_api_key(db: Session, raw_key: str) -> APIKey | None:
    """Used by Gateway: hash the key and look it up."""
    hashed = hashlib.sha256(raw_key.encode()).hexdigest()
    return db.query(APIKey).filter(
        APIKey.key_hash == hashed,
        APIKey.is_active == True
    ).first()
