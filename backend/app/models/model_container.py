"""
models/model_container.py
Tracks the live state of Docker containers for each AI model.
Brain manages containers at runtime using Docker SDK — this table is the source of truth.
"""
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.session import Base


class ModelContainer(Base):
    __tablename__ = "model_containers"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(Integer, ForeignKey("ai_models.id", ondelete="CASCADE"), unique=True, nullable=False)

    container_id = Column(String(100), nullable=True)   # Docker container ID
    port = Column(Integer, nullable=True)               # Dynamically assigned port (8100-9000)
    # "stopped" | "starting" | "running" | "error"
    status = Column(String(20), default="stopped", nullable=False)

    started_at = Column(DateTime(timezone=True), nullable=True)
    last_health_check = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    model = relationship("AIModel", back_populates="container")
