import os
import shutil

BASE_DOC_DIR = "documents/uploads"

TOP_CATEGORIES = ["Projects", "Automation_Docs", "Manual_Docs", "BA_Docs"]

PROJECT_TEMPLATE_FOLDERS = ["BRD", "Proposals", "Design", "Test_Artefacts"]

def ensure_base():
    os.makedirs(BASE_DOC_DIR, exist_ok=True)
    for c in TOP_CATEGORIES:
        os.makedirs(os.path.join(BASE_DOC_DIR, c), exist_ok=True)

def safe_name(name: str) -> str:
    # simple safe folder name
    return "".join(ch if ch.isalnum() or ch in ("_", "-", " ") else "_" for ch in name).strip()

def create_folder(path: str):
    os.makedirs(path, exist_ok=True)

def delete_folder(path: str):
    if os.path.exists(path):
        shutil.rmtree(path)

def list_folders(path: str):
    if not os.path.exists(path):
        return []
    return sorted([f for f in os.listdir(path) if os.path.isdir(os.path.join(path, f))])

def list_files(path: str):
    if not os.path.exists(path):
        return []
    return sorted([f for f in os.listdir(path) if os.path.isfile(os.path.join(path, f))])

def create_project_structure(project_name: str):
    ensure_base()
    project_name = safe_name(project_name)
    base = os.path.join(BASE_DOC_DIR, "Projects", project_name)
    create_folder(base)
    for sub in PROJECT_TEMPLATE_FOLDERS:
        create_folder(os.path.join(base, sub))
    return base
