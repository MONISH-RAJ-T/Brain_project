"""
api/v1/endpoints/admin.py
Admin-only endpoints: system stats, revenue overview, user disable.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db.session import get_db
from app.api.v1.deps import get_current_admin
from app.models.user import User
from app.models.ai_model import AIModel
from app.models.api_key import APIKey
from app.models.model_container import ModelContainer
from app.models.usage_log import UsageLog

router = APIRouter()


@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Return key system-wide stats for the admin dashboard overview."""
    total_users = db.query(func.count(User.id)).scalar()
    total_models = db.query(func.count(AIModel.id)).scalar()
    active_models = db.query(func.count(AIModel.id)).filter(AIModel.status == "active").scalar()
    running_containers = db.query(func.count(ModelContainer.id)).filter(ModelContainer.status == "running").scalar()
    total_keys = db.query(func.count(APIKey.id)).scalar()
    total_revenue = db.query(func.sum(UsageLog.cost_usd)).scalar() or 0

    return {
        "total_users": total_users,
        "total_models": total_models,
        "active_models": active_models,
        "running_containers": running_containers,
        "total_api_keys": total_keys,
        "total_revenue_usd": float(total_revenue),
    }


@router.get("/revenue")
def get_revenue_breakdown(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Revenue breakdown per model."""
    rows = (
        db.query(AIModel.name, func.sum(UsageLog.cost_usd).label("revenue"))
        .join(UsageLog, UsageLog.model_id == AIModel.id)
        .group_by(AIModel.name)
        .all()
    )
    return [{"model": r.name, "revenue_usd": float(r.revenue or 0)} for r in rows]


@router.post("/users/{user_id}/disable")
def disable_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: disable (suspend) a user account."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = False
    db.commit()
    return {"message": f"User {user_id} has been disabled"}


@router.post("/users/{user_id}/enable")
def enable_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: re-enable a suspended user account."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = True
    db.commit()
    return {"message": f"User {user_id} has been enabled"}


@router.get("/containers")
def list_all_containers(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: list all model containers with their status."""
    rows = (
        db.query(ModelContainer, AIModel.name.label("model_name"))
        .join(AIModel, AIModel.id == ModelContainer.model_id)
        .all()
    )
    result = []
    for container, model_name in rows:
        result.append({
            "id": container.id,
            "model_id": container.model_id,
            "model_name": model_name,
            "container_id": container.container_id,
            "port": container.port,
            "status": container.status,
            "started_at": container.started_at,
        })
    return result
