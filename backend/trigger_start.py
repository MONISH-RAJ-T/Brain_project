import sys
import os
from sqlalchemy.orm import Session

# Add current directory to path so we can import app
sys.path.append(os.getcwd())

from app.db.session import SessionLocal
from app.services import ai_model_service
from app.models.ai_model import AIModel
from app.models.api_key import APIKey
from app.models.user import User
from app.models.usage_log import UsageLog
from app.models.model_container import ModelContainer

def trigger_start(model_id: int):
    db = SessionLocal()
    try:
        print(f"Triggering start for model {model_id}...")
        container = ai_model_service.start_model_container(db, model_id)
        print(f"Success: Container {container.container_id} is {container.status} on port {container.port}")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    trigger_start(2)
