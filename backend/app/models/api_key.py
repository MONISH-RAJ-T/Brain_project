"""
models/api_key.py
API Keys table — one key per user per model.
Keys are stored as SHA-256 hashes; raw key shown to user only once.
"""
import hashlib
import secrets
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, BigInteger
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.session import Base


def _generate_key(model_name: str) -> tuple[str, str]:
    """Returns (raw_key, hashed_key). raw_key is shown once, hashed_key is stored."""
    random_part = secrets.token_urlsafe(32)
    prefix = model_name[:8].lower().replace("-", "").replace(" ", "")
    raw_key = f"brain_{prefix}_{random_part}"
    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()
    return raw_key, hashed_key


class APIKey(Base):
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    model_id = Column(Integer, ForeignKey("ai_models.id", ondelete="CASCADE"), nullable=False)

    name = Column(String(100), nullable=True)          # User-defined label
    key_hash = Column(String(64), unique=True, index=True, nullable=False)
    key_prefix = Column(String(30), nullable=False)    # First ~12 chars for display

    usage_limit = Column(BigInteger, nullable=True)    # NULL = unlimited
    usage_current = Column(BigInteger, default=0, nullable=False)

    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    last_used_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    owner = relationship("User", back_populates="api_keys")
    model = relationship("AIModel", back_populates="api_keys")
    usage_logs = relationship("UsageLog", back_populates="api_key", cascade="all, delete-orphan")
