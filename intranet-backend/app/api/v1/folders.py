# from fastapi import APIRouter, Query, Body
# from app.services.folder_service import (
#     list_folders,          # <- this exists in your service
#     create_folder,
#     delete_folder,
# )

# router = APIRouter(prefix="/api/v1", tags=["folders"])


# @router.get("/folders")
# def get_folders(category: str = Query(...)):
#     return {"category": category, "folders": list_folders(category, "")}


# @router.get("/folders/children")
# def get_children(category: str = Query(...), path: str = Query("")):
#     # IMPORTANT: use list_folders(), not list_subfolders()
#     return {"category": category, "path": path, "folders": list_folders(category, path)}


# @router.post("/folders")
# def post_folder(payload: dict = Body(...)):
#     category = payload.get("category")
#     path = payload.get("path")
#     create_folder(category, path)
#     return {"ok": True, "category": category, "path": path}


# @router.delete("/folders")
# def delete_folder_api(category: str = Query(...), path: str = Query(...)):
#     delete_folder(category, path)
#     return {"ok": True, "category": category, "path": path}














from fastapi import APIRouter, HTTPException
from pathlib import Path
from app.schemas.folder import FolderCreate
from app.services import folder_service
from app.services.folder_service import list_subfolders
from app.services.folder_service import list_folders, create_folder, delete_folder


router = APIRouter(prefix="/folders")

@router.get("")
def get_folders(category: str):
    return {"category": category, "folders": list_folders(category)}

@router.post("")
def post_folder(payload: FolderCreate):
    try:
        created = create_folder(payload.category, payload.path)
        return {"message": "Folder created", "path": created}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("")
def remove_folder(category: str, path: str):
    try:
        delete_folder(category, path)
        return {"message": "Folder deleted"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
@router.get("/children")
def get_children(category: str, path: str):
    return {"category": category, "path": path, "folders": folder_service.list_subfolders(category, path)}




#adjust this to your actual base uploads folder
BASE_UPLOAD_DIR = Path("storage/uploads")  # OR "uploads" depending on your project

def safe_join(base: Path, *paths: str) -> Path:
    p = (base / Path(*paths)).resolve()
    if not str(p).startswith(str(base.resolve())):
        raise ValueError("Invalid path traversal")
    return p

def list_subfolders(category: str, path: str = "") -> list[str]:
    base = safe_join(BASE_UPLOAD_DIR, category)
    target = safe_join(base, path) if path else base

    if not target.exists():
        return []
    if not target.is_dir():
        return []

    return sorted([d.name for d in target.iterdir() if d.is_dir()])
