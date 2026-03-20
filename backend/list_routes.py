import sys
import os
import warnings
warnings.filterwarnings("ignore")

sys.path.append(os.getcwd())
from app.main import app

print("--- START ROUTES ---")
for route in app.routes:
    if "/playground/" in route.path:
        methods = sorted(list(getattr(route, "methods", [])))
        print(f"PATH: {route.path} | METHODS: {methods}")
print("--- END ROUTES ---")
