from pathlib import Path
import os
from fastapi import UploadFile
import shutil
from app.storage.local_storage import safe_join, ensure_dir

ALLOWED_EXT = {".pdf", ".docx", ".xlsx", ".pptx", ".txt"}

# def list_files(category: str, folder: str) -> list[str]:
#     folder_path = safe_join(category, folder)
#     ensure_dir(folder_path)
#     return sorted([p.name for p in folder_path.iterdir() if p.is_file()])

# def save_upload(category: str, folder: str, file: UploadFile) -> str:
#     folder_path = safe_join(category, folder)
#     ensure_dir(folder_path)

#     filename = os.path.basename(file.filename)
#     ext = Path(filename).suffix.lower()
#     if ext and ext not in ALLOWED_EXT:
#         raise ValueError(f"Unsupported file type: {ext}")

#     dest = folder_path / filename
#     with dest.open("wb") as f:
#         f.write(file.file.read())
#     return str(dest)

# def get_file_path(category: str, folder: str, filename: str) -> Path:
#     filename = os.path.basename(filename)
#     return safe_join(category, folder, filename)

# def delete_file(category: str, folder: str, filename: str) -> None:
#     p = get_file_path(category, folder, filename)
#     if p.exists() and p.is_file():
#         p.unlink()



BASE_DIR = Path("storage/documents")
MAX_SIZE_MB = 25  # you can change later

def _folder_path(category: str, folder: str) -> Path:
    return BASE_DIR / category / folder

def list_files(category: str, folder: str):
    d = _folder_path(category, folder)
    if not d.exists():
        return []
    out = []
    for p in d.iterdir():
        if p.is_file():
            out.append({
                "name": p.name,
                "size": p.stat().st_size,
                "modified": int(p.stat().st_mtime)
            })
    return sorted(out, key=lambda x: x["name"].lower())

def save_upload(category: str, folder: str, file: UploadFile):
    d = _folder_path(category, folder)
    d.mkdir(parents=True, exist_ok=True)

    dest = d / file.filename
    # stream copy
    with dest.open("wb") as f:
        shutil.copyfileobj(file.file, f)

    return str(dest)

def get_file_path(category: str, folder: str, filename: str) -> Path:
    return _folder_path(category, folder) / filename

def delete_file(category: str, folder: str, filename: str):
    p = get_file_path(category, folder, filename)
    if p.exists():
        p.unlink()
