from fastapi import APIRouter, HTTPException
from pathlib import Path
import re

router = APIRouter(prefix="/documents")

BASE_DIR = Path("storage/documents")  # keep one place

def safe_name(s: str) -> str:
    s = (s or "").strip()
    if not s:
        raise ValueError("Empty name")
    # allow letters, numbers, space, dash, underscore
    if not re.match(r"^[a-zA-Z0-9 _-]+$", s):
        raise ValueError("Only letters, numbers, space, _ and - allowed")
    return s

@router.get("/folders")
def list_folders(category: str):
    try:
        category = safe_name(category)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    cat_dir = BASE_DIR / category
    if not cat_dir.exists():
        return {"category": category, "folders": []}

    folders = [p.name for p in cat_dir.iterdir() if p.is_dir()]
    folders.sort()
    return {"category": category, "folders": folders}

@router.post("/folders")
def create_folder(category: str, folder: str):
    try:
        category = safe_name(category)
        folder = safe_name(folder)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    target = BASE_DIR / category / folder
    target.mkdir(parents=True, exist_ok=True)
    return {"message": "Folder created", "category": category, "folder": folder}
