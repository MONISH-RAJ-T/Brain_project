import os
import httpx
import time
import json
import base64
import logging

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import Optional

from app.db.session import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.ai_model import AIModel
from app.models.model_container import ModelContainer
from app.schemas.ai_model import AIModelOut
from app.services.docker_service import _internal_port_for

logger = logging.getLogger(__name__)

# Note: Prefix is applied in v1/router.py
router = APIRouter()
_client = httpx.AsyncClient(timeout=120.0)

# Detect if we're running inside Docker ourselves
IN_DOCKER = os.path.exists("/.dockerenv")


@router.get("/health")
def playground_health():
    return {"status": "ok", "message": "Playground router is active"}


def _get_container_base_url(db: Session, model_id: int) -> tuple[str, AIModel]:
    """
    Return (base_url, model) for a running model container.
    """
    print(f"DEBUG: _get_container_base_url called for model_id={model_id}")
    model = db.query(AIModel).filter(AIModel.id == model_id).first()
    if not model:
        print(f"DEBUG: Model {model_id} not found")
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")

    container = db.query(ModelContainer).filter(ModelContainer.model_id == model_id).first()
    if not container or container.status != "running" or not container.port:
        print(f"DEBUG: Model {model_id} not running or no port")
        raise HTTPException(
            status_code=503,
            detail=f"Model '{model.name}' is not running. Ask admin to start it first."
        )

    internal_port = _internal_port_for(model.docker_image)
    container_name = f"brain_model_{model_id}"

    if IN_DOCKER:
        base_url = f"http://{container_name}:{internal_port}"
    else:
        base_url = f"http://localhost:{container.port}"

    print(f"DEBUG: routing to base_url={base_url}")
    return base_url, model


# ─────────────────────────────────────────────────────────────
# LLM Chat endpoint
# ─────────────────────────────────────────────────────────────
@router.post("/chat/{model_id}")
async def playground_chat(
    model_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Send a chat message to an LLM model container (OpenAI-compatible).
    """
    try:
        print(f"DEBUG: playground_chat start for model_id={model_id}")
        base_url, model = _get_container_base_url(db, model_id)
        is_ollama = "ollama" in model.docker_image.lower()

        if is_ollama:
            payload["model"] = model.docker_tag
            payload["stream"] = False
            target_url = f"{base_url}/api/chat"
        else:
            if "model" not in payload:
                payload["model"] = model.name
            target_url = f"{base_url}/v1/chat/completions"

        print(f"DEBUG: target_url={target_url}")
        print(f"DEBUG: payload={json.dumps(payload)}")

        try:
            start = time.time()
            resp = await _client.post(target_url, json=payload)
            latency = int((time.time() - start) * 1000)
            
            try:
                data = resp.json()
            except Exception:
                data = {"error": resp.text}

            if is_ollama and "message" in data:
                data = {
                    "choices": [{"message": data["message"], "finish_reason": "stop", "index": 0}],
                    "model": data.get("model"),
                }

            return JSONResponse(content={**data, "_latency_ms": latency}, status_code=resp.status_code)
        except httpx.RequestError as e:
            logger.error(f"HTPX error in playground_chat: {e}")
            raise HTTPException(status_code=502, detail=f"Model container unreachable: {e}")
    except Exception as e:
        import traceback
        print(f"CRITICAL ERROR in playground_chat: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────────────────────────
# Transcription endpoint
# ─────────────────────────────────────────────────────────────
@router.post("/transcribe/{model_id}")
async def playground_transcribe(
    model_id: int,
    file: UploadFile = File(...),
    language: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload audio/video file and transcribe."""
    print(f"DEBUG: playground_transcribe hit for model_id={model_id}")
    base_url, model = _get_container_base_url(db, model_id)
    target_url = f"{base_url}/v1/audio/transcriptions"

    content = await file.read()
    files = {"file": (file.filename, content, file.content_type or "audio/mpeg")}
    data = {}
    if language:
        data["language"] = language

    try:
        start = time.time()
        resp = await _client.post(target_url, files=files, data=data)
        latency = int((time.time() - start) * 1000)
        return JSONResponse(content={**resp.json(), "_latency_ms": latency}, status_code=resp.status_code)
    except httpx.RequestError as e:
        print(f"DEBUG: httpx error: {e}")
        raise HTTPException(status_code=502, detail=f"Model container unreachable: {e}")


# ─────────────────────────────────────────────────────────────
# Vision endpoint
# ─────────────────────────────────────────────────────────────
@router.post("/vision/{model_id}")
async def playground_vision(
    model_id: int,
    file: UploadFile = File(...),
    prompt: str = Form("Describe this image in detail."),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Send an image to a vision model container."""
    print(f"DEBUG: playground_vision hit for model_id={model_id}")
    base_url, model = _get_container_base_url(db, model_id)
    target_url = f"{base_url}/v1/chat/completions"

    raw_bytes = await file.read()
    b64 = base64.b64encode(raw_bytes).decode("utf-8")
    ext = (file.filename or "image.jpg").rsplit(".", 1)[-1].lower()
    mime = f"image/{ext if ext in ('jpg','jpeg','png','gif','webp') else 'jpeg'}"
    if mime == "image/jpg":
        mime = "image/jpeg"

    payload = {
        "model": model.name,
        "messages": [{
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
            ],
        }],
    }

    try:
        start = time.time()
        resp = await _client.post(target_url, json=payload)
        latency = int((time.time() - start) * 1000)
        return JSONResponse(content={**resp.json(), "_latency_ms": latency}, status_code=resp.status_code)
    except httpx.RequestError as e:
        print(f"DEBUG: httpx error: {e}")
        raise HTTPException(status_code=502, detail=f"Model container unreachable: {e}")


# ─────────────────────────────────────────────────────────────
# Available playground models
# ─────────────────────────────────────────────────────────────
@router.get("/models", response_model=list[AIModelOut])
def playground_models(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all active models that have a running container."""
    running_model_ids = {
        c.model_id for c in db.query(ModelContainer).filter(ModelContainer.status == "running").all()
    }
    return (
        db.query(AIModel)
        .filter(AIModel.status == "active", AIModel.id.in_(running_model_ids))
        .all()
    )
