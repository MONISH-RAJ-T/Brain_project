"""
models/ai_model.py
AI Models table — the catalog that an Admin manages.
"""
from sqlalchemy import Column, Integer, String, Boolean, Numeric, DateTime, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.session import Base


class AIModel(Base):
    __tablename__ = "ai_models"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)

    # Docker info
    docker_image = Column(String(255), nullable=False)
    docker_tag = Column(String(50), default="latest", nullable=False)

    # Model classification: "llm", "transcription", "vision", "embedding"
    model_type = Column(String(50), nullable=False)

    # Hardware: "cpu" | "gpu"
    hardware_type = Column(String(10), default="cpu", nullable=False)
    gpu_required = Column(Boolean, default=False, nullable=False)
    vram_required_gb = Column(Integer, nullable=True)   # Only filled when gpu_required=True

    # Pricing: "per_token" | "per_minute" | "per_request"
    pricing_unit = Column(String(20), nullable=False)
    pricing_rate = Column(Numeric(10, 6), nullable=False)  # USD per unit

    # Lifecycle: "pending" → "approved" → "active" → "disabled"
    status = Column(String(20), default="pending", nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    api_keys = relationship("APIKey", back_populates="model")
    container = relationship("ModelContainer", back_populates="model", uselist=False)
