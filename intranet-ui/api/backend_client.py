import requests
from config import BACKEND_BASE_URL

# ---------- Folders ----------
def api_list_folders(category: str):
    r = requests.get(f"{BACKEND_BASE_URL}/folders", params={"category": category}, timeout=20)
    r.raise_for_status()
    return r.json()["folders"]

def api_create_folder(category: str, path: str):
    payload = {"category": category, "path": path}
    r = requests.post(f"{BACKEND_BASE_URL}/folders", json=payload, timeout=20)
    r.raise_for_status()
    return r.json()

def api_delete_folder(category: str, path: str):
    r = requests.delete(f"{BACKEND_BASE_URL}/folders", params={"category": category, "path": path}, timeout=20)
    r.raise_for_status()
    return r.json()

# ---------- Documents ----------
def api_list_documents(category: str, folder: str):
    r = requests.get(f"{BACKEND_BASE_URL}/documents", params={"category": category, "folder": folder}, timeout=20)
    r.raise_for_status()
    return r.json()["files"]

def api_upload_document(category: str, folder: str, uploaded_file):
    # uploaded_file is Streamlit UploadedFile
    files = {"file": (uploaded_file.name, uploaded_file.getvalue())}
    params = {"category": category, "folder": folder}
    r = requests.post(f"{BACKEND_BASE_URL}/documents/upload", params=params, files=files, timeout=60)
    r.raise_for_status()
    return r.json()

def api_download_url(category: str, folder: str, filename: str) -> str:
    # We’ll fetch bytes in Streamlit using requests (below)
    return f"{BACKEND_BASE_URL}/documents/download?category={category}&folder={folder}&filename={filename}"

def api_download_bytes(category: str, folder: str, filename: str) -> bytes:
    r = requests.get(f"{BACKEND_BASE_URL}/documents/download",
                     params={"category": category, "folder": folder, "filename": filename},
                     timeout=60)
    r.raise_for_status()
    return r.content

def api_delete_document(category: str, folder: str, filename: str):
    r = requests.delete(f"{BACKEND_BASE_URL}/documents",
                        params={"category": category, "folder": folder, "filename": filename},
                        timeout=20)
    r.raise_for_status()
    return r.json()

def api_list_children(category: str, path: str):
    r = requests.get(f"{BACKEND_BASE_URL}/folders/children",
                     params={"category": category, "path": path}, timeout=20)
    r.raise_for_status()
    return r.json()["folders"]

def _as_list(payload, key):
    # payload can be list or dict
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        return payload.get(key, [])
    return []



def _folders_payload_to_list(data):
    # API may return {"folders":[...]} or direct [...]
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        return data.get("folders", [])
    return []

def _docs_payload_to_list(data):
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        return data.get("documents") or data.get("files") or []
    return []




def api_list_folders(category: str):
    r = requests.get(f"{BACKEND_BASE_URL}/folders", params={"category": category})
    r.raise_for_status()
    return _as_list(r.json(), "folders")

def api_list_children(category: str, path: str):
    r = requests.get(f"{BACKEND_BASE_URL}/folders/children", params={"category": category, "path": path})
    r.raise_for_status()
    return _as_list(r.json(), "folders")

# def api_list_documents(category: str, path: str):
#     r = requests.get(f"{BACKEND_BASE_URL}/documents", params={"category": category, "folder": path})
#     r.raise_for_status()
#     # Your backend might use "documents" or "files"
#     data = r.json()
#     if isinstance(data, dict):
#         return data.get("documents") or data.get("files") or []
#     return data


def api_list_documents(category: str, path: str):
    # try common param names
    for key in ("path", "folder", "folder_path"):
        r = requests.get(
            f"{BACKEND_BASE_URL}/documents",
            params={"category": category, key: path},
        )
        if r.status_code != 422:
            r.raise_for_status()
            data = r.json()
            if isinstance(data, dict):
                return data.get("documents") or data.get("files") or []
            return data

    # if all failed, raise last response
    r.raise_for_status()
