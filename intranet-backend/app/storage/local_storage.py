from pathlib import Path
from app.core.config import BASE_STORAGE_DIR

def safe_join(*parts: str) -> Path:
    # Basic safe join (prevents ".." path traversal)
    cleaned = [p.replace("\\", "/").strip().strip("/") for p in parts]
    if any(".." in p.split("/") for p in cleaned):
        raise ValueError("Invalid path segment")
    return BASE_STORAGE_DIR.joinpath(*cleaned)

def ensure_dir(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)
