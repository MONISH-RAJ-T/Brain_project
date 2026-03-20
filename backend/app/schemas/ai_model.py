"""schemas/ai_model.py — Pydantic models for AI model management."""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class AIModelBase(BaseModel):
    name: str
    description: Optional[str] = None
    docker_image: str
    docker_tag: str = "latest"
    model_type: str            # "llm" | "transcription" | "vision" | "embedding"
    hardware_type: str = "cpu" # "cpu" | "gpu"
    gpu_required: bool = False
    vram_required_gb: Optional[int] = None
    pricing_unit: str          # "per_token" | "per_minute" | "per_request"
    pricing_rate: float

    model_config = {
        "from_attributes": True,
        "protected_namespaces": ()
    }


class AIModelCreate(AIModelBase):
    pass


class AIModelUpdate(BaseModel):
    description: Optional[str] = None
    pricing_rate: Optional[float] = None
    pricing_unit: Optional[str] = None
    status: Optional[str] = None
    docker_tag: Optional[str] = None
    gpu_required: Optional[bool] = None
    vram_required_gb: Optional[int] = None


class AIModelOut(AIModelBase):
    id: int
    status: str
    created_at: datetime
