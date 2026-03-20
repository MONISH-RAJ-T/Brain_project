"""
models/usage_log.py
Usage Logs — every API call is logged here for billing.
"""
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Numeric, BigInteger
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.session import Base


class UsageLog(Base):
    __tablename__ = "usage_logs"

    id = Column(Integer, primary_key=True, index=True)
    api_key_id = Column(Integer, ForeignKey("api_keys.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    model_id = Column(Integer, ForeignKey("ai_models.id"), nullable=False)

    # Metering fields (filled based on model type)
    tokens_in = Column(BigInteger, default=0)          # LLM: input tokens
    tokens_out = Column(BigInteger, default=0)         # LLM: output tokens
    audio_seconds = Column(Integer, default=0)         # Transcription: duration
    request_count = Column(Integer, default=1)         # Vision/embedding: # of requests

    # Billing
    cost_usd = Column(Numeric(10, 6), default=0)

    # Request metadata
    latency_ms = Column(Integer, nullable=True)
    status_code = Column(Integer, default=200)
    error_message = Column(String(500), nullable=True)

    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationships
    api_key = relationship("APIKey", back_populates="usage_logs")
