"""
api/v1/endpoints/usage.py
Usage & billing views for users and admins.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.db.session import get_db
from app.api.v1.deps import get_current_user, get_current_admin
from app.models.user import User
from app.schemas.usage_log import UsageLogOut
from app.services import billing_service

router = APIRouter()


@router.get("/me", response_model=List[UsageLogOut])
def my_usage(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """User: view all usage logs (and costs) for their account."""
    return billing_service.get_usage_for_user(db, current_user.id)


@router.get("/me/cost")
def my_total_cost(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total = billing_service.get_total_cost_for_user(db, current_user.id)
    return {"user_id": current_user.id, "total_cost_usd": total}


@router.get("/key/{key_id}", response_model=List[UsageLogOut])
def usage_by_key(
    key_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """View usage logs for a specific API key."""
    return billing_service.get_usage_for_key(db, key_id)


@router.get("/all", response_model=List[UsageLogOut])
def all_usage(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: view all usage logs across all users."""
    from app.models.usage_log import UsageLog
    return db.query(UsageLog).order_by(UsageLog.timestamp.desc()).limit(500).all()


@router.get("/user/{user_id}", response_model=List[UsageLogOut])
def user_usage_admin(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: view all usage logs for a specific user."""
    return billing_service.get_usage_for_user(db, user_id)
