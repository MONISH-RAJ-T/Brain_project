"""schemas/model_container.py — Pydantic schema for ModelContainer responses."""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ModelContainerOut(BaseModel):
    id: int
    model_id: int
    container_id: Optional[str] = None
    port: Optional[int] = None
    status: str
    started_at: Optional[datetime] = None
    last_health_check: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {
        "from_attributes": True,
        "protected_namespaces": ()
    }
