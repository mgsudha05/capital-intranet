from pathlib import Path
import shutil

import os
from app.storage.local_storage import safe_join, ensure_dir

# def list_folders(category: str) -> list[str]:
#     base = safe_join(category)
#     ensure_dir(base)
#     return sorted([p.name for p in base.iterdir() if p.is_dir()])

def create_folder(category: str, rel_path: str) -> str:
    folder_path = safe_join(category, rel_path)
    ensure_dir(folder_path)
    return str(folder_path)

def delete_folder(category: str, rel_path: str) -> None:
    folder_path = safe_join(category, rel_path)
    if folder_path.exists() and folder_path.is_dir():
        shutil.rmtree(folder_path)
def list_subfolders(category: str, rel_path: str) -> list[str]:
    base = safe_join(category, rel_path)
    ensure_dir(base)
    return sorted([p.name for p in base.iterdir() if p.is_dir()])


def safe_join(base: str, *paths: str) -> str:
    # Prevent path traversal
    final = os.path.normpath(os.path.join(base, *paths))
    if not os.path.abspath(final).startswith(os.path.abspath(base)):
        raise ValueError("Invalid path")
    return final

def list_folders(path: str) -> list[str]:
    if not os.path.exists(path):
        return []
    return sorted([d for d in os.listdir(path) if os.path.isdir(os.path.join(path, d))])

def list_files(path: str) -> list[str]:
    if not os.path.exists(path):
        return []
    return sorted([f for f in os.listdir(path) if os.path.isfile(os.path.join(path, f))])
