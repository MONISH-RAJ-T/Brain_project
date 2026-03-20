"""
api/v1/endpoints/api_keys.py
API Key management: generate, list, revoke.
Enforces 1-key-per-user-per-model rule.
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import List
from app.db.session import get_db
from app.api.v1.deps import get_current_user, get_current_admin
from app.models.user import User
from app.schemas.api_key import APIKeyCreate, APIKeyOut, APIKeyCreatedResponse
from app.services import api_key_service

router = APIRouter()


@router.post("/", response_model=APIKeyCreatedResponse, status_code=status.HTTP_201_CREATED)
def generate_key(
    key_in: APIKeyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate a new API key for a given model.
    The raw key is returned ONCE here — store it safely.
    """
    api_key, raw_key = api_key_service.create_api_key(db, current_user.id, key_in)
    return APIKeyCreatedResponse(
        id=api_key.id,
        model_id=api_key.model_id,
        name=api_key.name,
        key_prefix=api_key.key_prefix,
        usage_limit=api_key.usage_limit,
        usage_current=api_key.usage_current,
        is_active=api_key.is_active,
        created_at=api_key.created_at,
        last_used_at=api_key.last_used_at,
        raw_key=raw_key,
    )


@router.get("/", response_model=List[APIKeyOut])
def my_keys(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all API keys for the logged-in user."""
    return api_key_service.get_keys_for_user(db, current_user.id)


@router.get("/all", response_model=List[APIKeyOut])
def all_keys(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: list all API keys across all users."""
    return api_key_service.get_all_keys(db)


@router.delete("/{key_id}", status_code=204)
def revoke_key(
    key_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    is_admin = current_user.role == "admin"
    api_key_service.revoke_key(db, key_id, current_user.id, is_admin=is_admin)
