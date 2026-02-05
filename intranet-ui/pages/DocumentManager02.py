# intranet-ui/pages/DocumentManager.py
import os
import requests
import streamlit as st

from utils.ui import apply_theme
from utils.nav import top_nav
from auth.session_timeout import enforce_session_timeout
from auth.logout import logout

# =====================================================
# CONFIG
# =====================================================
DEFAULT_BACKEND = os.getenv("BACKEND_BASE_URL", "http://127.0.0.1:8000")

def normalize_base(url: str) -> str:
    """
    Accepts either:
      http://127.0.0.1:8000
      http://127.0.0.1:8000/api/v1
    Returns base API root:
      http://127.0.0.1:8000/api/v1
    """
    url = (url or "").rstrip("/")
    if url.endswith("/api/v1"):
        return url
    return url + "/api/v1"

API_BASE = normalize_base(DEFAULT_BACKEND)
CATEGORY = "Projects"

# =====================================================
# AUTH GUARD
# =====================================================
if not st.session_state.get("authenticated"):
    st.switch_page("pages/Login.py")

enforce_session_timeout()
apply_theme()
top_nav(current_page="documents")  # keep your nav highlight as "documents"
st.markdown("---")

# Header (logout)
h1, h2 = st.columns([6, 1])
with h2:
    if st.button("🚪 Logout"):
        logout()

user = st.session_state.get("user", {})
is_admin = (user.get("role") == "Admin")

st.markdown("## 📂 Document Manager (DMS)")

# =====================================================
# SESSION STATE
# =====================================================
if "dm_project" not in st.session_state:
    st.session_state.dm_project = None

# folder under project. use "(root)" for project root
if "dm_folder" not in st.session_state:
    st.session_state.dm_folder = "(root)"

# =====================================================
# BACKEND HELPERS
# =====================================================
def _raise_for_status(r: requests.Response):
    try:
        r.raise_for_status()
    except requests.HTTPError as e:
        # show server message if any
        try:
            detail = r.json()
        except Exception:
            detail = r.text
        raise RuntimeError(f"{e} | {detail}")

def api_list_projects() -> list[str]:
    r = requests.get(f"{API_BASE}/folders", params={"category": CATEGORY}, timeout=10)
    _raise_for_status(r)
    data = r.json()
    # backend may return {"category":..., "folders":[...]} or list directly
    if isinstance(data, dict) and "folders" in data:
        return data["folders"] or []
    if isinstance(data, list):
        return data
    return []

def api_list_children(path: str) -> list[str]:
    r = requests.get(f"{API_BASE}/folders/children", params={"category": CATEGORY, "path": path}, timeout=10)
    _raise_for_status(r)
    data = r.json()
    if isinstance(data, dict) and "folders" in data:
        return data["folders"] or []
    if isinstance(data, list):
        return data
    return []

def api_create_folder(rel_path: str):
    # expects body {category, path}
    r = requests.post(f"{API_BASE}/folders", json={"category": CATEGORY, "path": rel_path}, timeout=15)
    _raise_for_status(r)
    return r.json()

def api_delete_folder(rel_path: str):
    # optional endpoint; if you have DELETE with params:
    r = requests.delete(f"{API_BASE}/folders", params={"category": CATEGORY, "path": rel_path}, timeout=15)
    _raise_for_status(r)
    return r.json()

def api_list_docs(rel_path: str) -> list[str]:
    # list documents under Projects/<rel_path>
    r = requests.get(f"{API_BASE}/documents", params={"category": CATEGORY, "path": rel_path}, timeout=15)
    _raise_for_status(r)
    data = r.json()
    if isinstance(data, dict) and "documents" in data:
        return data["documents"] or []
    if isinstance(data, list):
        return data
    return []

def api_download_bytes(rel_path: str) -> bytes:
    r = requests.get(f"{API_BASE}/documents/download", params={"category": CATEGORY, "path": rel_path}, timeout=30)
    _raise_for_status(r)
    return r.content

def api_upload(rel_path: str, up_file):
    # expects multipart form: file, category, path
    files = {"file": (up_file.name, up_file.getvalue(), up_file.type or "application/octet-stream")}
    data = {"category": CATEGORY, "path": rel_path}
    r = requests.post(f"{API_BASE}/documents/upload", data=data, files=files, timeout=60)
    _raise_for_status(r)
    return r.json()

def api_delete_doc(rel_path: str):
    # optional endpoint
    r = requests.delete(f"{API_BASE}/documents", params={"category": CATEGORY, "path": rel_path}, timeout=15)
    _raise_for_status(r)
    return r.json()

def api_search(q: str, scope: str, project: str | None):
    params = {"q": q, "scope": scope, "category": CATEGORY}
    # if your backend supports project filter, send it
    if project:
        params["project"] = project
    r = requests.get(f"{API_BASE}/search", params=params, timeout=30)
    _raise_for_status(r)
    return r.json()

# =====================================================
# TOP: GLOBAL SEARCH (filename only)
# =====================================================
st.markdown("### 🔎 Global Search (filename only)")

# Load projects once (for dropdowns)
try:
    _projects = api_list_projects()
except Exception as e:
    _projects = []
    st.error(f"Backend not reachable or error loading projects: {e}")

with st.form("dm_search_form", clear_on_submit=False):
    q = st.text_input(
        "Search file name",
        placeholder="e.g., shares, brd, mom, proposal",
        key="dm_search_q"
    ).strip()

    scope_ui = st.selectbox("Scope", ["All Projects", "One Project"], key="dm_search_scope")

    picked_project = None
    if scope_ui == "One Project":
        picked_project = st.selectbox("Choose Project", ["(select)"] + _projects, key="dm_search_project")

    submitted = st.form_submit_button("Search")

if submitted:
    if not q:
        st.warning("Please type a keyword.")
    else:
        scope = "all" if scope_ui == "All Projects" else "project"
        proj = None if scope == "all" else (None if picked_project == "(select)" else picked_project)

        if scope == "project" and not proj:
            st.error("Please choose a project.")
        else:
            try:
                res = api_search(q=q, scope=scope, project=proj)
                results = res.get("results", [])
                st.caption(f"Found: {res.get('count', len(results))} result(s)")

                if not results:
                    st.info("No matching documents found.")
                else:
                    for item in results[:100]:
                        # expected keys: project, folder, filename, path
                        filename = item.get("filename", "")
                        path = item.get("path", "")  # relative under project root: "SAB/Shares.xlsx" or "Shares.xlsx"
                        project = item.get("project", "")
                        folder = item.get("folder", "")

                        c1, c2, c3 = st.columns([6, 2, 2])
                        with c1:
                            st.write(f"📄 **{filename}**")
                            st.caption(f"Project: {project} | Folder: {folder} | Path: {path}")

                        with c2:
                            if st.button("Open", key=f"sr_open_{path}"):
                                # Navigate: if path includes "Project/Folder/.."
                                # If it's "(projects-root)" keep project None
                                if project == "(projects-root)":
                                    st.warning("This file is under Projects root. Please move it under a project for best DMS structure.")
                                else:
                                    st.session_state.dm_project = project
                                    # folder value can be "(root)" or a real folder
                                    st.session_state.dm_folder = "(root)" if folder in ("(root)", "", None) else folder
                                st.rerun()

                        with c3:
                            # Quick download from search
                            try:
                                data = api_download_bytes(path if project != "(projects-root)" else path)
                                st.download_button(
                                    "⬇ Download",
                                    data=data,
                                    file_name=filename,
                                    mime="application/octet-stream",
                                    key=f"sr_dl_{path}",
                                    use_container_width=True
                                )
                            except Exception as e:
                                st.button("⬇ Download", disabled=True, use_container_width=True, key=f"sr_dldis_{path}")
            except Exception as e:
                st.error(f"Search failed: {e}")

st.markdown("---")

# =====================================================
# MAIN LAYOUT: LEFT (Projects/Folders) + RIGHT (Docs)
# =====================================================
left, right = st.columns([2, 4], gap="large")

# ---------------- LEFT ----------------
with left:
    st.markdown("### 🗂 Projects")

    if not _projects:
        st.info("No projects found (or backend not reachable).")
    else:
        # keep the selected project stable
        project_pick = st.selectbox(
            "Select Project",
            ["(select)"] + _projects,
            index=(["(select)"] + _projects).index(st.session_state.dm_project) if st.session_state.dm_project in _projects else 0,
            key="dm_project_pick"
        )

        if project_pick == "(select)":
            st.session_state.dm_project = None
            st.session_state.dm_folder = "(root)"
        else:
            st.session_state.dm_project = project_pick

    st.markdown("### 📁 Folders")

    if not st.session_state.dm_project:
        st.info("Select a project to browse folders.")
    else:
        proj = st.session_state.dm_project

        # list children under project (subfolders)
        try:
            children = api_list_children(proj)
        except Exception as e:
            children = []
            st.warning(f"Could not load folders: {e}")

        folder_options = ["(root)"] + children
        folder_pick = st.selectbox(
            "Select Folder",
            folder_options,
            index=folder_options.index(st.session_state.dm_folder) if st.session_state.dm_folder in folder_options else 0,
            key="dm_folder_pick"
        )
        st.session_state.dm_folder = folder_pick

        # Create folder under project (simple, safe)
        st.markdown("#### ➕ Create folder under project")
        new_folder = st.text_input("Folder name", placeholder="e.g., BRD, MOM, Reports", key="dm_new_folder").strip()

        if st.button("Create Folder", use_container_width=True, key="dm_create_folder_btn"):
            if not new_folder:
                st.warning("Please enter folder name.")
            else:
                try:
                    api_create_folder(f"{proj}/{new_folder}")
                    st.success("Folder created.")
                    st.rerun()
                except Exception as e:
                    st.error(f"Create folder failed: {e}")

        # Admin delete folder (no dialogs; use popover)
        if is_admin and st.session_state.dm_folder not in ("(root)", None, ""):
            folder_to_delete = f"{proj}/{st.session_state.dm_folder}"
            with st.popover("🗑 Delete this folder (Admin)"):
                st.warning(f"Delete folder **{folder_to_delete}** ?")
                st.caption("This may remove all documents inside (depending on backend implementation).")
                c1, c2 = st.columns(2)
                with c1:
                    st.button("Cancel", use_container_width=True, key="dm_del_folder_cancel")
                with c2:
                    if st.button("Confirm Delete", type="primary", use_container_width=True, key="dm_del_folder_confirm"):
                        try:
                            api_delete_folder(folder_to_delete)
                            st.success("Folder deleted.")
                            st.session_state.dm_folder = "(root)"
                            st.rerun()
                        except Exception as e:
                            st.error(f"Delete folder failed: {e}")

# ---------------- RIGHT ----------------
with right:
    st.markdown("### 📍 Location")

    if not st.session_state.dm_project:
        st.info("Choose a project to view documents.")
    else:
        proj = st.session_state.dm_project
        folder = st.session_state.dm_folder

        if folder == "(root)":
            rel_path = proj
            st.markdown(f"**Documents > Projects > {proj}**")
        else:
            rel_path = f"{proj}/{folder}"
            st.markdown(f"**Documents > Projects > {proj} > {folder}**")

        st.markdown("---")

        # Upload
        st.markdown("### ⬆ Upload")
        up = st.file_uploader("Choose file", type=["pdf", "docx", "xlsx", "pptx"], key="dm_uploader")
        if st.button("Upload", type="primary", key="dm_upload_btn"):
            if not up:
                st.warning("Please choose a file.")
            else:
                try:
                    api_upload(rel_path, up)
                    st.success("Uploaded successfully.")
                    st.rerun()
                except Exception as e:
                    st.error(f"Upload failed: {e}")

        st.markdown("---")

        # Documents list
        st.markdown("### 📄 Documents")

        try:
            docs = api_list_docs(rel_path)
        except Exception as e:
            docs = []
            st.error(f"Failed to load documents: {e}")

        # folder-local search (quick filter)
        local_q = st.text_input("Filter in this folder", placeholder="type filename...", key="dm_local_filter").strip().lower()
        if local_q:
            docs = [d for d in docs if local_q in d.lower()]

        if not docs:
            st.info("No documents found in this location.")
        else:
            for fname in docs:
                file_rel = f"{rel_path}/{fname}" if folder != "(root)" else f"{proj}/{fname}"

                c1, c2, c3 = st.columns([6, 2, 1])

                with c1:
                    st.write(f"📄 {fname}")

                with c2:
                    try:
                        data = api_download_bytes(file_rel)
                        st.download_button(
                            "⬇ Download",
                            data=data,
                            file_name=fname,
                            mime="application/octet-stream",
                            key=f"dm_dl_{file_rel}",
                            use_container_width=True
                        )
                    except Exception:
                        st.download_button(
                            "⬇ Download",
                            data=b"",
                            file_name=fname,
                            mime="application/octet-stream",
                            key=f"dm_dl_dis_{file_rel}",
                            use_container_width=True,
                            disabled=True
                        )

                with c3:
                    if is_admin:
                        with st.popover("🗑", use_container_width=True):
                            st.warning(f"Delete **{fname}** ?")
                            c1x, c2x = st.columns(2)
                            with c1x:
                                st.button("Cancel", use_container_width=True, key=f"dm_del_cancel_{file_rel}")
                            with c2x:
                                if st.button("Delete", type="primary", use_container_width=True, key=f"dm_del_confirm_{file_rel}"):
                                    try:
                                        api_delete_doc(file_rel)
                                        st.success("Deleted.")
                                        st.rerun()
                                    except Exception as e:
                                        st.error(f"Delete failed: {e}")
                    else:
                        st.button("🗑", disabled=True, use_container_width=True, key=f"dm_del_dis_{file_rel}")
