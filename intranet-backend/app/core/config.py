from pathlib import Path

BASE_STORAGE_DIR = Path("data")  # backend-local storage
BASE_STORAGE_DIR.mkdir(parents=True, exist_ok=True)

import os

UPLOAD_BASE = os.getenv(
    "UPLOAD_BASE",
    r"C:\Users\DELL\Desktop\Projects\capital_intranet\Documents\uploads"
)
