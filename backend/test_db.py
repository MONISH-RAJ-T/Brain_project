import sys
import os
from sqlalchemy.orm import Session
sys.path.append(os.getcwd())

from app.db.session import SessionLocal
from app.models.ai_model import AIModel
from app.models.api_key import APIKey
from app.models.user import User
from app.models.usage_log import UsageLog
from app.models.model_container import ModelContainer

print("Testing DB and Models...")
db = SessionLocal()
try:
    model = db.query(AIModel).first()
    print(f"Found model: {model.name if model else 'None'}")
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()
