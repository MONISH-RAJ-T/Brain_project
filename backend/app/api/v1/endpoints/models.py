"""
api/v1/endpoints/models.py
AI Model management routes (Admin creates/approves/disables, Users browse).
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import List
from app.db.session import get_db
from app.api.v1.deps import get_current_user, get_current_admin
from app.models.user import User
from app.schemas.ai_model import AIModelCreate, AIModelUpdate, AIModelOut
from app.schemas.model_container import ModelContainerOut
from app.services import ai_model_service

router = APIRouter()


@router.get("/", response_model=List[AIModelOut])
def list_models(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Users see only active models; admins see all."""
    if current_user.role == "admin":
        return ai_model_service.get_all_models(db)
    return ai_model_service.get_active_models(db)


@router.get("/{model_id}", response_model=AIModelOut)
def get_model(model_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return ai_model_service.get_model_by_id(db, model_id)


@router.post("/", response_model=AIModelOut, status_code=status.HTTP_201_CREATED)
def create_model(
    model_in: AIModelCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: register a new AI model in the catalog."""
    return ai_model_service.create_model(db, model_in)


@router.post("/{model_id}/approve", response_model=AIModelOut)
def approve_model(
    model_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: approve a pending model — makes it visible to users."""
    return ai_model_service.approve_model(db, model_id)


@router.patch("/{model_id}", response_model=AIModelOut)
def update_model(
    model_id: int,
    model_in: AIModelUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return ai_model_service.update_model(db, model_id, model_in)


@router.delete("/{model_id}", status_code=204)
def delete_model(
    model_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    ai_model_service.delete_model(db, model_id)


@router.post("/{model_id}/start", response_model=ModelContainerOut)
def start_container(
    model_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: pull image and start Docker container for a model."""
    return ai_model_service.start_model_container(db, model_id)


@router.post("/{model_id}/stop", response_model=ModelContainerOut)
def stop_container(
    model_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: stop the running Docker container for a model."""
    return ai_model_service.stop_model_container(db, model_id)


@router.get("/{model_id}/container", response_model=ModelContainerOut)
def get_container(
    model_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Admin: get current container status for a model."""
    return ai_model_service.get_container_info(db, model_id)
