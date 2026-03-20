"""
db/init_db.py
Creates all tables at startup using the SQLAlchemy models.
"""
from app.db.session import engine, Base

# Import all models so SQLAlchemy knows about them before create_all
from app.models import user, ai_model, api_key, usage_log, model_container  # noqa


def init_db():
    Base.metadata.create_all(bind=engine)
