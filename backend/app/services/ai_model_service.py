"""
services/ai_model_service.py
Business logic for managing AI models in the catalog.
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.ai_model import AIModel
from app.models.model_container import ModelContainer
from app.schemas.ai_model import AIModelCreate, AIModelUpdate
from app.services import docker_service
from datetime import datetime, timezone


def get_all_models(db: Session, skip: int = 0, limit: int = 100):
    return db.query(AIModel).offset(skip).limit(limit).all()


def get_active_models(db: Session):
    """Return only models that are active — visible to users in the dashboard."""
    return db.query(AIModel).filter(AIModel.status == "active").all()


def get_model_by_id(db: Session, model_id: int) -> AIModel | None:
    return db.query(AIModel).filter(AIModel.id == model_id).first()


def get_model_by_name(db: Session, name: str) -> AIModel | None:
    return db.query(AIModel).filter(AIModel.name == name).first()


def create_model(db: Session, model_in: AIModelCreate) -> AIModel:
    if get_model_by_name(db, model_in.name):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Model with name '{model_in.name}' already exists."
        )
    model = AIModel(**model_in.model_dump())
    db.add(model)
    db.flush()  # Get the ID before container entry

    # Create the container tracking record (starts as "stopped")
    container = ModelContainer(model_id=model.id, status="stopped")
    db.add(container)

    db.commit()
    db.refresh(model)
    return model


def approve_model(db: Session, model_id: int) -> AIModel:
    """Admin action: move model from 'pending' → 'active'."""
    model = get_model_by_id(db, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    if model.status not in ("pending", "disabled"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot approve a model with status '{model.status}'"
        )
    model.status = "active"
    db.commit()
    db.refresh(model)
    return model


def update_model(db: Session, model_id: int, model_in: AIModelUpdate) -> AIModel:
    model = get_model_by_id(db, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    update_data = model_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(model, field, value)
    db.commit()
    db.refresh(model)
    return model


def delete_model(db: Session, model_id: int):
    model = get_model_by_id(db, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    # Stop container if running
    if model.container and model.container.container_id:
        docker_service.stop_container(model.container.container_id)
    db.delete(model)
    db.commit()


def start_model_container(db: Session, model_id: int) -> ModelContainer:
    """Admin: pull image and start the Docker container for a model."""
    model = get_model_by_id(db, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    if model.status not in ("active", "disabled"):
        raise HTTPException(status_code=400, detail=f"Cannot start model with status '{model.status}'. Approve it first.")

    container_rec = db.query(ModelContainer).filter(ModelContainer.model_id == model_id).first()
    if not container_rec:
        container_rec = ModelContainer(model_id=model_id, status="starting")
        db.add(container_rec)
    else:
        container_rec.status = "starting"
    db.commit()

    try:
        # docker_service.start_container is fully self-contained:
        # - For ollama/ollama: uses model.docker_tag as the Ollama model name (e.g. "gemma3:4b")
        # - For other images:  uses docker_image:docker_tag normally
        result = docker_service.start_container(
            model_id,
            model.docker_image,
            model.docker_tag,
        )
        container_rec.container_id = result["container_id"]
        container_rec.port         = result["port"]
        container_rec.status       = "running"
        container_rec.started_at   = datetime.now(timezone.utc)
        model.status = "active"
    except Exception as e:
        container_rec.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Failed to start container: {str(e)}")

    db.commit()
    db.refresh(container_rec)
    return container_rec


def stop_model_container(db: Session, model_id: int) -> ModelContainer:
    """Admin: stop the running Docker container for a model."""
    model = get_model_by_id(db, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")

    container_rec = db.query(ModelContainer).filter(ModelContainer.model_id == model_id).first()
    if not container_rec or not container_rec.container_id:
        raise HTTPException(status_code=400, detail="No container found for this model")

    docker_service.stop_container(container_rec.container_id)
    container_rec.status = "stopped"
    container_rec.container_id = None
    container_rec.port = None
    db.commit()
    db.refresh(container_rec)
    return container_rec


def get_container_info(db: Session, model_id: int) -> ModelContainer:
    """Get current container status for a model."""
    container_rec = db.query(ModelContainer).filter(ModelContainer.model_id == model_id).first()
    if not container_rec:
        raise HTTPException(status_code=404, detail="No container record for this model")
    # Sync status with real Docker state
    if container_rec.container_id:
        live_status = docker_service.get_container_status(container_rec.container_id)
        if live_status == "exited":
            container_rec.status = "stopped"
        elif live_status == "running":
            container_rec.status = "running"
        elif live_status == "not_found":
            container_rec.status = "stopped"
            container_rec.container_id = None
        db.commit()
    return container_rec
