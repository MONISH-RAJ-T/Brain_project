"""api/v1/router.py — Central router that includes all endpoint routers."""
from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, models, api_keys, usage, admin, playground

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(models.router, prefix="/models", tags=["Models"])
api_router.include_router(api_keys.router, prefix="/keys", tags=["API Keys"])
api_router.include_router(usage.router, prefix="/usage", tags=["Usage & Billing"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin"])
api_router.include_router(playground.router, prefix="/playground", tags=["Playground"])
