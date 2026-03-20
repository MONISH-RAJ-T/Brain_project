import sys
import os
sys.path.append(os.getcwd())

from app.db.session import SessionLocal
from app.models.ai_model import AIModel

db = SessionLocal()
models = db.query(AIModel).all()
print("--- START MODELS ---")
for m in models:
    print(f"ID: {m.id} | Name: {m.name} | Status: {m.status}")
print("--- END MODELS ---")
db.close()
