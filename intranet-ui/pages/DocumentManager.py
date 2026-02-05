import streamlit as st
import os

from utils.ui import apply_theme
from utils.nav import top_nav
from auth.session_timeout import enforce_session_timeout
from auth.logout import logout
from services.folder_service import list_folders, list_files
from services.document_service import get_file_bytes


from api.backend_client import (
    api_list_folders,
    api_list_children,
    api_create_folder,
    api_delete_folder,
    api_list_documents,
    api_upload_document,
    api_download_bytes,
    api_delete_document,
    api_list_children,
    api_list_documents
)
#st.write("DEBUG projects:", api_list_folders("Projects"))


# Always show on top of the page
st.markdown("## 📂 Document Manager")

use_backend = st.toggle(
    "Use Backend APIs (FastAPI)",
    value=st.session_state.get("use_backend", True),
    key="use_backend_toggle"
)
st.session_state["use_backend"] = use_backend
#st.caption(f"DEBUG: use_backend={st.session_state.get('use_backend')} | current_project={st.session_state.get('current_project')}")

st.markdown("---")


st.markdown("### 🔎 Search Documents")

# ---------- Load projects once ----------
try:
    all_projects = api_list_folders("Projects") if use_backend else list_folders(
        os.path.join("documents", "uploads", "Projects")
    )
except Exception as e:
    all_projects = []
    st.error(f"Could not load projects: {e}")

# ---------- Search Form ----------
with st.form("global_search_form", clear_on_submit=False):
    q = st.text_input(
        "Search (folder or filename)",
        placeholder="e.g., SAB, BRD, MoM, proposal, Reports",
        key="global_search_q"
    ).strip().lower()

    scope = st.selectbox(
        "Scope",
        ["Current Project", "All Projects"],
        key="global_search_scope"
    )

    selected_project = None
    if scope == "Current Project":
        selected_project = st.selectbox(
            "Choose Project",
            ["(select project)"] + all_projects,
            key="global_search_project_pick"
        )

    submitted = st.form_submit_button("Search")

# ---------- Helpers ----------
def safe_list_children(category: str, path: str):
    try:
        return api_list_children(category, path) if use_backend else list_folders(
            os.path.join("documents", "uploads", category, path)
        )
    except Exception:
        return []

def safe_list_docs(category: str, path: str):
    try:
        return api_list_documents(category, path) if use_backend else list_files(
            os.path.join("documents", "uploads", category, path)
        )
    except Exception:
        return []

def safe_download_bytes(category: str, folder_path: str, filename: str):
    # backend expected: api_download_bytes(category, path, filename)
    return api_download_bytes(category, folder_path, filename)

# ---------- Results ----------
if submitted:
    if not q:
        st.warning("Please type a keyword.")
    else:
        if scope == "Current Project":
            if not selected_project or selected_project == "(select project)":
                st.error("Please choose a project to search.")
                projects_to_search = []
            else:
                projects_to_search = [selected_project]
        else:
            projects_to_search = all_projects

        hits_files = []    # (project, folder, filename)
        hits_folders = []  # (project, folder)

        for proj in projects_to_search:
            # project root docs
            for fname in safe_list_docs("Projects", proj):
                if q in fname.lower():
                    hits_files.append((proj, "(root)", fname))

            # project subfolders
            subfolders = safe_list_children("Projects", proj)
            for sf in subfolders:
                if q in sf.lower():
                    hits_folders.append((proj, sf))

                for fname in safe_list_docs("Projects", f"{proj}/{sf}"):
                    if q in fname.lower():
                        hits_files.append((proj, sf, fname))

        st.markdown("#### Results")

        if not hits_files and not hits_folders:
            st.info("No matching folders/files found.")
        else:
            # ---- folders ----
            if hits_folders:
                st.markdown("**📁 Matching folders**")
                for proj, sf in hits_folders[:50]:
                    c1, c2 = st.columns([6, 2])
                    with c1:
                        st.write(f"📁 **{sf}**")
                        st.caption(f"Project: {proj}")
                    with c2:
                        if st.button("Open", key=f"open_folder_{proj}_{sf}"):
                            st.session_state["dm_open_project"] = proj
                            st.session_state["dm_open_folder"] = sf
                            st.rerun()

            # ---- files ----
            if hits_files:
                st.markdown("**📄 Matching documents**")
                for proj, sf, fname in hits_files[:50]:
                    c1, c2 = st.columns([6, 2])
                    with c1:
                        st.write(f"📄 **{fname}**")
                        st.caption(f"Project: {proj}  |  Folder: {sf}")
                    with c2:
                        if st.button("Open", key=f"open_file_{proj}_{sf}_{fname}"):
                            st.session_state["dm_open_project"] = proj
                            st.session_state["dm_open_folder"] = sf
                            st.rerun()

# ---------- Opened Folder Panel ----------
st.markdown("---")
st.markdown("### 📂 Opened Folder")

open_proj = st.session_state.get("dm_open_project")
open_folder = st.session_state.get("dm_open_folder")

if not open_proj:
    st.info("Open a folder/file from results to view documents here.")
else:
    # folder path for API/local
    if open_folder in (None, "(root)"):
        folder_path = open_proj
        label = f"{open_proj} / (root)"
    else:
        folder_path = f"{open_proj}/{open_folder}"
        label = f"{open_proj} / {open_folder}"

    st.caption(f"Viewing: **{label}**")

    docs = safe_list_docs("Projects", folder_path)

    if not docs:
        st.info("No documents in this folder.")
    else:
        for fname in docs:
            r1, r2 = st.columns([6, 2])
            with r1:
                st.write(f"📄 {fname}")
            with r2:
                try:
                    if use_backend:
                        b = safe_download_bytes("Projects", folder_path, fname)
                        st.download_button(
                            "⬇ Download",
                            data=b,
                            file_name=fname,
                            mime="application/octet-stream",
                            key=f"dl_{folder_path}_{fname}",
                            use_container_width=True
                        )
                    else:
                        fpath = os.path.join("documents", "uploads", "Projects", folder_path, fname)
                        st.download_button(
                            "⬇ Download",
                            data=get_file_bytes(fpath),
                            file_name=fname,
                            mime="application/octet-stream",
                            key=f"dl_local_{fpath}",
                            use_container_width=True
                        )
                except Exception as e:
                    st.caption(f"Download failed: {e}")


# st.markdown("### 🔎 Search Documents")

# # Load projects once (used by both scopes)
# try:
#     all_projects = api_list_folders("Projects") if use_backend else list_folders(
#         os.path.join("documents", "uploads", "Projects")
#     )
# except Exception as e:
#     all_projects = []
#     st.error(f"Could not load projects: {e}")

# with st.form("global_search_form", clear_on_submit=False):
#     q = st.text_input(
#         "Search (folder or filename)",
#         placeholder="e.g., SAB, BRD, MoM, proposal, Reports",
#         key="global_search_q"
#     ).strip().lower()

#     scope = st.selectbox(
#         "Scope",
#         ["Current Project", "All Projects"],
#         key="global_search_scope"
#     )

#     # Professional UX: allow choosing project right here
#     selected_project = None
#     if scope == "Current Project":
#         selected_project = st.selectbox(
#             "Choose Project",
#             ["(select project)"] + all_projects,
#             key="global_search_project_pick"
#         )

#     submitted = st.form_submit_button("Search")

# # ---------- RESULTS ----------
# if submitted:
#     if not q:
#         st.warning("Please type a keyword.")
#     else:
#         # Decide project list
#         if scope == "Current Project":
#             if not selected_project or selected_project == "(select project)":
#                 st.error("Please choose a project to search.")
#                 projects_to_search = []
#             else:
#                 projects_to_search = [selected_project]
#         else:
#             projects_to_search = all_projects

#         # Helpers
#         def safe_list_children(category: str, path: str):
#             try:
#                 return api_list_children(category, path) if use_backend else list_folders(
#                     os.path.join("documents", "uploads", category, path)
#                 )
#             except Exception:
#                 return []

#         def safe_list_docs(category: str, path: str):
#             try:
#                 return api_list_documents(category, path) if use_backend else list_files(
#                     os.path.join("documents", "uploads", category, path)
#                 )
#             except Exception:
#                 return []

#         hits_files = []    # (project, folder, filename)
#         hits_folders = []  # (project, folder)

#         # Search logic: project root + first-level subfolders
#         for proj in projects_to_search:
#             # 1) project root documents
#             root_docs = safe_list_docs("Projects", proj)
#             for fname in root_docs:
#                 if q in fname.lower():
#                     hits_files.append((proj, "(root)", fname))

#             # 2) folders under project
#             subfolders = safe_list_children("Projects", proj)

#             # Folder name matching
#             for sf in subfolders:
#                 if q in sf.lower():
#                     hits_folders.append((proj, sf))

#                 # documents under each folder
#                 docs = safe_list_docs("Projects", f"{proj}/{sf}")
#                 for fname in docs:
#                     if q in fname.lower():
#                         hits_files.append((proj, sf, fname))

#         # ---------- Render ----------
#         st.markdown("#### Results")

#         if not hits_files and not hits_folders:
#             st.info("No matching folders/files found.")
#         else:
#             # Folders first
#             if hits_folders:
#                 st.markdown("**📁 Matching folders**")
#                 for proj, sf in hits_folders[:50]:
#                     c1, c2 = st.columns([6, 2])
#                     with c1:
#                         st.write(f"📁 **{sf}**")
#                         st.caption(f"Project: {proj}")
#                     with c2:
#                         if st.button("Open Folder", key=f"open_folder_{proj}_{sf}"):
#                             st.session_state["doc_category"] = "Projects" 
#                             st.session_state["dm_open_project"] = proj
#                             st.session_state["dm_open_project"] = sf
#                             st.rerun()
#                             #st.switch_page("pages/DocumentManger.py")   

#             # Files
#             if hits_files:
#                 st.markdown("**📄 Matching documents**")
#                 for proj, sf, fname in hits_files[:50]:
#                     c1, c2 = st.columns([6, 2])
#                     with c1:
#                         st.write(f"📄 **{fname}**")
#                         st.caption(f"Project: {proj}  |  Folder: {sf}")
#                     with c2:
#                         if st.button("Open Location", key=f"open_file_{proj}_{sf}_{fname}"):
#                             st.session_state["current_project"] = proj
#                             st.session_state["current_folder"] = None if sf == "(root)" else sf
#                             st.rerun()





# =========================
# AUTH GUARD
# =========================
if not st.session_state.get("authenticated"):
    st.switch_page("pages/Login.py")

enforce_session_timeout()
apply_theme()
top_nav(current_page="documents")
st.markdown("---")

# Header
h1, h2 = st.columns([6, 1])
with h2:
    if st.button("🚪 Logout", key="dm_logout"):
        logout()

user = st.session_state.get("user", {})
is_admin = (user.get("role") == "Admin")

st.markdown("## 🗂 Document Manager")
st.caption(f"Logged in as **{user.get('name', 'User')}** | Role: **{user.get('role', 'Employee')}**")

# =========================
# SESSION STATE (stable, minimal)
# =========================
if "dm_project" not in st.session_state:
    st.session_state.dm_project = None

if "dm_folder" not in st.session_state:
    st.session_state.dm_folder = None  # subfolder under project

if "dm_refresh" not in st.session_state:
    st.session_state.dm_refresh = 0  # bump to refresh lists


def dm_reset_selection():
    st.session_state.dm_project = None
    st.session_state.dm_folder = None


# =========================
# TOP ACTION BAR (Create + Upload)
# =========================
with st.expander("➕ Actions", expanded=True):
    a1, a2, a3 = st.columns([2, 2, 3])

    # Create Project
    with a1:
        with st.form("dm_create_project"):
            project_name = st.text_input("Create Project", placeholder="e.g., SAB", key="dm_new_project")
            create_proj = st.form_submit_button("Create")
            if create_proj:
                if not project_name.strip():
                    st.error("Enter a project name.")
                else:
                    try:
                        # create base folder under Projects
                        api_create_folder("Projects", project_name.strip())
                        st.success("Project created.")
                        st.session_state.dm_refresh += 1
                        st.session_state.dm_project = project_name.strip()
                        st.session_state.dm_folder = None
                        st.rerun()
                    except Exception as e:
                        st.error(f"Create project failed: {e}")

    # Create Subfolder under selected project
    with a2:
        with st.form("dm_create_subfolder"):
            subfolder_name = st.text_input("Create Subfolder", placeholder="e.g., BRD / FRD / Automation", key="dm_new_sub")
            create_sub = st.form_submit_button("Create Subfolder")
            if create_sub:
                if not st.session_state.dm_project:
                    st.error("Select a project first.")
                elif not subfolder_name.strip():
                    st.error("Enter a subfolder name.")
                else:
                    try:
                        rel_path = f"{st.session_state.dm_project}/{subfolder_name.strip()}"
                        api_create_folder("Projects", rel_path)
                        st.success("Subfolder created.")
                        st.session_state.dm_refresh += 1
                        st.session_state.dm_folder = subfolder_name.strip()
                        st.rerun()
                    except Exception as e:
                        st.error(f"Create subfolder failed: {e}")

    # Upload to selected folder
    with a3:
        st.markdown("**Upload Document**")
        up = st.file_uploader(
            "Choose file",
            type=["pdf", "docx", "xlsx", "pptx"],
            key="dm_uploader",
            label_visibility="collapsed",
        )

        upload_target = None
        if st.session_state.dm_project and st.session_state.dm_folder:
            upload_target = f"{st.session_state.dm_project}/{st.session_state.dm_folder}"

        u1, u2 = st.columns([2, 1])
        with u1:
            st.caption(f"Target: `{upload_target}`" if upload_target else "Target: select Project + Subfolder")
        with u2:
            if st.button("Upload", type="primary", disabled=(upload_target is None), key="dm_upload_btn"):
                if not up:
                    st.error("Select a file first.")
                else:
                    try:
                        api_upload_document("Projects", upload_target, up)
                        st.success("Uploaded.")
                        st.session_state.dm_refresh += 1
                        st.rerun()
                    except Exception as e:
                        st.error(f"Upload failed: {e}")

st.markdown("---")

# =========================
# MAIN LAYOUT: LEFT NAV + RIGHT CONTENT
# =========================
left, right = st.columns([2, 5], gap="large")

# -------- LEFT: Navigation (Projects -> Subfolders)
with left:
    st.markdown("### 📌 Navigation")

    # Projects list
    try:
        projects = api_list_folders("Projects")
    except Exception as e:
        st.error(f"Failed to load projects: {e}")
        projects = []

    sel_proj = st.selectbox(
        "Projects",
        ["(select)"] + projects,
        key=f"dm_project_select_{st.session_state.dm_refresh}",
    )

    if sel_proj == "(select)":
        st.session_state.dm_project = None
        st.session_state.dm_folder = None
    else:
        st.session_state.dm_project = sel_proj

    # Subfolders for selected project
    subfolders = []
    if st.session_state.dm_project:
        try:
            subfolders = api_list_children("Projects", st.session_state.dm_project)
        except Exception as e:
            st.warning(f"Could not load subfolders: {e}")
            subfolders = []

    sel_sub = st.selectbox(
        "Subfolders",
        ["(select)"] + subfolders if st.session_state.dm_project else ["(select)"],
        key=f"dm_sub_select_{st.session_state.dm_refresh}",
        disabled=(st.session_state.dm_project is None),
    )

    if sel_sub == "(select)":
        st.session_state.dm_folder = None
    else:
        st.session_state.dm_folder = sel_sub

    # Admin delete selected folder (Project or Subfolder)
    if is_admin:
        st.markdown("---")
        st.markdown("### 🧹 Admin")
        if st.session_state.dm_project and st.button("🗑 Delete Project", use_container_width=True, key="dm_del_project"):
            with st.popover("Confirm Delete Project", use_container_width=True):
                st.warning(f"Delete project **{st.session_state.dm_project}**? This removes everything inside.")
                c1, c2 = st.columns(2)
                with c1:
                    st.button("Cancel", use_container_width=True, key="dm_cancel_del_proj")
                with c2:
                    if st.button("Confirm", type="primary", use_container_width=True, key="dm_confirm_del_proj"):
                        api_delete_folder("Projects", st.session_state.dm_project)
                        dm_reset_selection()
                        st.session_state.dm_refresh += 1
                        st.success("Project deleted.")
                        st.rerun()

        if st.session_state.dm_project and st.session_state.dm_folder and st.button("🗑 Delete Subfolder", use_container_width=True, key="dm_del_sub"):
            with st.popover("Confirm Delete Subfolder", use_container_width=True):
                st.warning(f"Delete folder **{st.session_state.dm_folder}** under **{st.session_state.dm_project}**?")
                c1, c2 = st.columns(2)
                with c1:
                    st.button("Cancel", use_container_width=True, key="dm_cancel_del_sub")
                with c2:
                    if st.button("Confirm", type="primary", use_container_width=True, key="dm_confirm_del_sub"):
                        api_delete_folder("Projects", f"{st.session_state.dm_project}/{st.session_state.dm_folder}")
                        st.session_state.dm_folder = None
                        st.session_state.dm_refresh += 1
                        st.success("Subfolder deleted.")
                        st.rerun()


# -------- RIGHT: Content (Files)
with right:
    # Breadcrumb
    if st.session_state.dm_project and st.session_state.dm_folder:
        st.markdown(f"**📍 Documents > Projects > {st.session_state.dm_project} > {st.session_state.dm_folder}**")
    elif st.session_state.dm_project:
        st.markdown(f"**📍 Documents > Projects > {st.session_state.dm_project}**")
    else:
        st.markdown("**📍 Documents > Projects**")

    st.markdown("---")

    if not (st.session_state.dm_project and st.session_state.dm_folder):
        st.info("Select a Project and Subfolder to view documents.")
    else:
        folder_path = f"{st.session_state.dm_project}/{st.session_state.dm_folder}"

        # Search box

        search = st.text_input("🔎 Search files", placeholder="Type file name...", key="dm_search").strip().lower()

        # Load files
        try:
            files = api_list_documents("Projects", folder_path)
        except Exception as e:
            st.error(f"Failed to load documents: {e}")
            files = []

        if search:
            files = [f for f in files if search in f.lower()]

        if not files:
            st.info("No documents found." if search else "No documents in this folder yet.")
        else:
            st.markdown("### 📄 Files")

            for fname in files:
                c1, c2, c3 = st.columns([6, 2, 1])

                with c1:
                    st.write(f"📄 {fname}")

                with c2:
                    data = api_download_bytes("Projects", folder_path, fname)
                    st.download_button(
                        "⬇ Download",
                        data=data,
                        file_name=fname,
                        mime="application/octet-stream",
                        key=f"dm_dl_{folder_path}_{fname}",
                        use_container_width=True,
                    )

                with c3:
                    if is_admin:
                        with st.popover("🗑", use_container_width=True):
                            st.warning(f"Delete **{fname}**?")
                            x1, x2 = st.columns(2)
                            with x1:
                                st.button("Cancel", use_container_width=True, key=f"dm_cancel_{folder_path}_{fname}")
                            with x2:
                                if st.button("Delete", type="primary", use_container_width=True, key=f"dm_confirm_{folder_path}_{fname}"):
                                    api_delete_document("Projects", folder_path, fname)
                                    st.success("Deleted.")
                                    st.session_state.dm_refresh += 1
                                    st.rerun()
                    else:
                        st.button("🗑", disabled=True, use_container_width=True, key=f"dm_disabled_{folder_path}_{fname}")
