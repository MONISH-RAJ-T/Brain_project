"""
services/docker_service.py
Manages Docker containers for AI models using the Docker SDK.

Design:
- All model containers join the same Docker network as brain_backend
  → reachable by container name: http://brain_model_1:11434

Ollama convention (ZERO code changes needed for new models):
  Docker Image : ollama/ollama
  Docker Tag   : <ollama model tag>  e.g.  gemma3:4b  |  llama3.2:3b  |  mistral:7b
  The tag field IS the Ollama model to pull inside the container.
  The actual Docker image pulled is always  ollama/ollama:latest

Non-Ollama images (Whisper, etc.):
  Docker Image : onerahmet/openai-whisper-asr-webservice
  Docker Tag   : latest   (normal Docker tag)
  These images contain the model — just pull and run.
"""
import docker
import os
import time
import logging
import httpx
from docker.errors import DockerException, APIError

logger = logging.getLogger(__name__)

PORT_RANGE_START = 8100
PORT_RANGE_END   = 9000

# Map image name substring → internal container port
IMAGE_PORT_MAP = {
    "ollama":    11434,
    "whisper":    9000,
    "__default__": 8080,
}


def _get_client():
    try:
        return docker.from_env()
    except DockerException as e:
        raise RuntimeError(f"Cannot connect to Docker daemon: {e}")


def _get_docker_network() -> str:
    """Find the Docker network brain_backend is on. Falls back to 'bridge'."""
    client = _get_client()
    try:
        backend = client.containers.get("brain_backend")
        networks = list(backend.attrs["NetworkSettings"]["Networks"].keys())
        if networks:
            logger.info(f"Using Docker network: {networks[0]}")
            return networks[0]
    except Exception as e:
        logger.warning(f"Could not detect backend network: {e}")
    return "bridge"


def _internal_port_for(image: str) -> int:
    """Return the port the container listens on internally."""
    image_lower = image.lower()
    for key, port in IMAGE_PORT_MAP.items():
        if key != "__default__" and key in image_lower:
            return port
    return IMAGE_PORT_MAP["__default__"]


def find_free_port() -> int:
    """Scan 8100–9000 to find a port not used by existing containers."""
    client = _get_client()
    used_ports = set()
    for container in client.containers.list():
        for port_bindings in container.ports.values():
            if port_bindings:
                for b in port_bindings:
                    try:
                        used_ports.add(int(b["HostPort"]))
                    except Exception:
                        pass
    for port in range(PORT_RANGE_START, PORT_RANGE_END):
        if port not in used_ports:
            return port
    raise RuntimeError("No free ports available in range 8100–9000")


IN_DOCKER = os.path.exists("/.dockerenv")


def _ollama_pull_model(container_name: str, model_name: str, host_port: int, timeout: int = 600):
    """
    Wait for Ollama to be healthy, then POST /api/pull to pull the model.

    URL strategy:
    - Inside Docker  → http://{container_name}:11434  (Docker bridge DNS)
    - Outside Docker → http://localhost:{host_port}    (mapped host port)
    """
    if IN_DOCKER:
        base_url = f"http://{container_name}:11434"
    else:
        base_url = f"http://localhost:{host_port}"

    deadline = time.time() + 60
    logger.info(f"Waiting for Ollama at {base_url} ...")
    while time.time() < deadline:
        try:
            resp = httpx.get(f"{base_url}/api/tags", timeout=3.0)
            if resp.status_code == 200:
                break
        except Exception:
            pass
        time.sleep(2)
    else:
        raise RuntimeError("Ollama container did not become healthy within 60s")

    logger.info(f"Pulling Ollama model '{model_name}' (this may take several minutes) ...")
    with httpx.Client(timeout=timeout) as client:
        try:
            with client.stream("POST", f"{base_url}/api/pull", json={"name": model_name}) as resp:
                if resp.status_code != 200:
                    raise RuntimeError(f"Ollama pull failed with status {resp.status_code}")
                for line in resp.iter_lines():
                    if line:
                        # Use print so it definitely shows up in docker logs for the user
                        print(f"[ollama pull] {line}")
                        logger.info(f"[ollama pull] {line}")
        except Exception as e:
            logger.error(f"Error during Ollama pull: {e}")
            raise RuntimeError(f"Failed to pull model '{model_name}': {e}")
    logger.info(f"Ollama model '{model_name}' pull complete")


def start_container(model_id: int, image: str, tag: str = "latest") -> dict:
    """
    Start a Docker container for a model.

    Ollama images (image contains 'ollama'):
      - Always runs  ollama/ollama:latest  as the Docker image.
      - `tag`  IS the Ollama model name  (e.g. "gemma3:4b", "llama3.2:3b").
      - After startup, pulls that model inside the running Ollama container.

    All other images:
      - Runs  {image}:{tag}  — the model is baked into the Docker image.

    Returns { container_id, port, container_name }
    """
    client = _get_client()
    network        = _get_docker_network()
    is_ollama      = "ollama" in image.lower()
    container_name = f"brain_model_{model_id}"

    if is_ollama:
        docker_image  = "ollama/ollama:latest"
        ollama_model  = tag              # tag = Ollama model name, e.g. "gemma3:4b"
        internal_port = 11434
    else:
        docker_image  = f"{image}:{tag}"
        ollama_model  = None
        internal_port = _internal_port_for(image)

    host_port = find_free_port()

    # Remove stale container with same name
    try:
        old = client.containers.get(container_name)
        old.remove(force=True)
        logger.info(f"Removed old container {container_name}")
    except Exception:
        pass

    environment = {"OLLAMA_ORIGINS": "*"} if is_ollama else {}

    logger.info(f"Starting {container_name} | image={docker_image} | host_port={host_port}")
    container = client.containers.run(
        docker_image,
        name=container_name,
        detach=True,
        ports={f"{internal_port}/tcp": host_port},
        environment=environment,
        labels={"brain.model_id": str(model_id)},
        restart_policy={"Name": "unless-stopped"},
    )

    # Attach new container to the backend's Docker network
    try:
        net = client.networks.get(network)
        net.connect(container_name)
        logger.info(f"Attached {container_name} to network '{network}'")
    except Exception as e:
        logger.warning(f"Could not attach to network '{network}': {e}")

    # For Ollama: wait for health and pull the Ollama model
    if is_ollama and ollama_model:
        _ollama_pull_model(container_name, ollama_model, host_port)

    logger.info(f"Container {container.short_id} ready — model {model_id} on port {host_port}")
    return {
        "container_id":   container.id,
        "port":           host_port,
        "container_name": container_name,
    }


def stop_container(container_id: str) -> bool:
    """Stop and remove a running container."""
    client = _get_client()
    try:
        container = client.containers.get(container_id)
        container.stop(timeout=10)
        container.remove()
        logger.info(f"Stopped and removed container {container_id[:12]}")
        return True
    except Exception as e:
        logger.error(f"Failed to stop container {container_id}: {e}")
        return False


def get_container_status(container_id: str) -> str:
    """Returns container status: running, stopped, error, not_found."""
    client = _get_client()
    try:
        container = client.containers.get(container_id)
        return container.status  # "running", "exited", "created", etc.
    except Exception:
        return "not_found"


def health_check(container_name: str, internal_port: int) -> bool:
    """Ping container via Docker network hostname — works inside Docker."""
    try:
        resp = httpx.get(f"http://{container_name}:{internal_port}/api/tags", timeout=3.0)
        return resp.status_code == 200
    except Exception:
        return False
