import os
import streamlit as st

from utils.ui import apply_theme
from utils.nav import top_nav
from auth.session_timeout import enforce_session_timeout
from auth.logout import logout
from api.backend_client import api_list_children

from api.backend_client import (
    api_list_folders, api_create_folder, api_delete_folder,
    api_list_documents, api_upload_document, api_download_bytes, api_delete_document
)

use_backend = st.toggle("Use Backend APIs (FastAPI)", value=True)

from services.folder_service import (
    ensure_base,
    TOP_CATEGORIES,
    create_project_structure,
    create_folder,
    delete_folder,
    list_folders,
    list_files,
)
from services.document_service import (
    save_file_to_folder,
    get_file_bytes,
    delete_file,
)

# =====================================================
# AUTH GUARD
# =====================================================
if not st.session_state.get("authenticated"):
    st.switch_page("pages/Login.py")

enforce_session_timeout()
apply_theme()
top_nav(current_page="documents")
st.markdown("---")

# Header (logout)
h1, h2 = st.columns([6, 1])
with h2:
    if st.button("🚪 Logout"):
        logout()

user = st.session_state.get("user", {})
is_admin = (user.get("role") == "Admin")

ensure_base()

st.markdown("## 📂 Documents")

# =====================================================
# SESSION STATE
# =====================================================
if "doc_category" not in st.session_state:
    # choose a sensible default if exists, else first
    st.session_state.doc_category = TOP_CATEGORIES[0] if TOP_CATEGORIES else "Automation_Docs"

if "current_folder" not in st.session_state:
    st.session_state.current_folder = None

# =====================================================
# CATEGORY SELECTOR
# =====================================================
doc_category = st.selectbox(
    "Document Category",
    TOP_CATEGORIES,
    index=TOP_CATEGORIES.index(st.session_state.doc_category),
    key="doc_category_select",
)

# Reset folder on category change
if doc_category != st.session_state.doc_category:
    st.session_state.doc_category = doc_category
    st.session_state.current_folder = None
    st.rerun()

base_path = os.path.join("documents", "uploads", st.session_state.doc_category)

st.caption(f"Logged in as **{user.get('name', 'User')}** | Role: **{user.get('role', 'Employee')}**")
st.markdown("---")

# =====================================================
# CREATE SECTION
# =====================================================
st.markdown("### 🏗 Create")

if st.session_state.doc_category == "Projects":
    with st.form("create_project"):
        project_name = st.text_input("Project Name", placeholder="e.g., Project Phoenix")
        submitted = st.form_submit_button("Create Project")
        if submitted:
            if not project_name.strip():
                st.error("Please enter a project name.")
            else:
                create_project_structure(project_name.strip())
                st.success("Project created.")
                st.rerun()
else:
    with st.form("create_folder"):
        folder_name = st.text_input("Folder Name", placeholder="e.g., Framework, Reports, Runbooks")
        submitted = st.form_submit_button("Create Folder")
        if submitted:
            if not folder_name.strip():
                st.error("Please enter a folder name.")
            else:
                create_folder(os.path.join(base_path, folder_name.strip()))
                st.success("Folder created.")
                st.rerun()

st.markdown("---")

# =====================================================
# BREADCRUMB
# =====================================================
def breadcrumb(category: str, folder: str | None):
    if folder:
        st.markdown(f"**📍 Documents  >  {category}  >  {folder}**")
    else:
        st.markdown(f"**📍 Documents  >  {category}**")

# =====================================================
# MAIN LAYOUT
# =====================================================
left, right = st.columns([2, 4], gap="large")

# ---------------- LEFT: FOLDERS ----------------
with left:
    st.markdown("### 📁 Folders")

    folders = list_folders(base_path)

    if not folders:
        st.info("No folders available. Create one above.")
        st.session_state.current_folder = None
    else:
        selected = st.selectbox(
            "Select Folder",
            ["(select)"] + folders,
        
            key=f"folder_select_{st.session_state.doc_category}",
        )

        if selected == "(select)":
            st.session_state.current_folder = None
        else:
            st.session_state.current_folder = selected

    # ---- Create subfolder under selected project (Backend mode) ----
st.markdown("### ➕ Create Folder under this Project")

sub_col1, sub_col2 = st.columns([3, 1])

with sub_col1:
    new_subfolder = st.text_input(
        "Folder name",
        placeholder="e.g., BRD, FRD, Automation, Reports, MoM",
        key="new_project_subfolder"
    )

with sub_col2:
    create_sub = st.button("Create", use_container_width=True)
    project = st.session_state.get("current_project")

if create_sub:
    # project = st.session_state.get("current_project")
    if not project:
        st.error("Please select a project first.")
    elif not new_subfolder.strip():
        st.error("Please enter folder name.")
    else:
       # Create: Projects/<ProjectName>/<SubFolder>
        rel_path = f"{project}/{new_subfolder.strip()}"
        try:
            api_create_folder("Projects", rel_path)
            st.success(f"Created folder: {new_subfolder.strip()}")
            st.rerun()
        except Exception as e:
            st.error(f"Failed to create folder: {e}")

    st.markdown("### 📁 Project Folders")
subfolders = []
if project:
  try:
      subfolders = api_list_children("Projects", project)
  except Exception as e:
    st.warning(f"Could not load subfolders: {e}")

if subfolders:
    cols = st.columns(4)
    for i, sub in enumerate(subfolders):
        with cols[i % 4]:
            if st.button(f"📂 {sub}", use_container_width=True, key=f"open_{project}_{sub}"):
                st.session_state.current_path = f"{project}/{sub}"   # store relative
                st.session_state.upload_path = f"{project}/{sub}"
                st.rerun()
else:
    st.info("No folders under this project yet. Create one above.")


    # Admin-only folder delete with popup confirmation
    if is_admin and st.session_state.current_folder:
        with st.popover("🗑 Delete Folder"):
            st.warning(
                f"Delete folder **{st.session_state.current_folder}**?\n\n"
                "All documents inside will be removed."
            )
            c1, c2 = st.columns(2)
            with c1:
                st.button("❌ Cancel", use_container_width=True)
                   
            with c2:
                if st.button("🗑 Confirm Delete", type="primary", use_container_width=True):
                    delete_folder(os.path.join(base_path, st.session_state.current_folder))
                    st.session_state.current_folder = None
                    st.success("Folder deleted.")
                    st.rerun()

# ---------------- RIGHT: CONTENT ----------------
with right:
    breadcrumb(st.session_state.doc_category, st.session_state.current_folder)

    if not st.session_state.current_folder:
        st.info("Select a folder on the left to view/upload documents.")
    else:
        current_path = os.path.join(base_path, st.session_state.current_folder)

        # ---------- Upload (contextual) ----------
        st.markdown("### ⬆ Upload Document")
        up_file = st.file_uploader(
            "Choose file",
            type=["pdf", "docx", "xlsx", "pptx"],
            key="doc_uploader",
        )
        if st.button("Upload", type="primary"):
            if not up_file:
                st.error("Please choose a file.")
            else:
                save_file_to_folder(up_file, current_path)
                st.success("Uploaded successfully.")
                st.rerun()

        st.markdown("---")

        # ---------- Search ----------
        search = st.text_input("🔎 Search within this folder", placeholder="Type file name...").strip().lower()

        # ---------- Documents ----------
        st.markdown("### 📄 Documents")
        all_files = list_files(current_path)
        files = [f for f in all_files if (search in f.lower())] if search else all_files

        if not files:
            st.info("No documents found." if search else "No documents in this folder yet.")
        else:
            for f in files:
                fpath = os.path.join(current_path, f)
                row1, row2, row3 = st.columns([6, 2, 1])

                with row1:
                    st.write(f"📄 {f}")

                with row2:
                    st.download_button(
                        "⬇ Download",
                        data=get_file_bytes(fpath),
                        file_name=f,
                        mime="application/octet-stream",
                        key=f"dl_{fpath}",
                        use_container_width=True,
                    )

                with row3:
                    if is_admin:
                        # popup confirm delete per file
                        with st.popover("🗑", use_container_width=True):
                            st.warning(f"Delete **{f}**?")
                            c1, c2 = st.columns(2)
                            with c1:
                                st.button("Cancel", use_container_width=True, key=f"cancel_{fpath}")
                                  
                            with c2:
                                if st.button("Delete", type="primary", use_container_width=True, key=f"confirm_{fpath}"):
                                    delete_file(fpath)
                                    st.success("Deleted.")
                                    st.rerun()
                    else:
                        st.button("🗑", disabled=True, use_container_width=True, key=f"del_disabled_{fpath}")

# import os
# import streamlit as st

# from utils.ui import apply_theme
# from utils.nav import top_nav
# from auth.session_timeout import enforce_session_timeout
# from auth.logout import logout

# # Backend client
# from api.backend_client import (
#     api_list_folders, api_create_folder, api_delete_folder,
#     api_list_children,
#     api_list_documents, api_upload_document, api_download_bytes, api_delete_document
# )

# # Local services (MVP)
# from services.folder_service import (
#     ensure_base,
#     TOP_CATEGORIES,
#     create_project_structure,
#     create_folder,
#     delete_folder,
#     list_folders,
#     list_files,
# )
# from services.document_service import (
#     save_file_to_folder,
#     get_file_bytes,
#     delete_file,
# )

# # =====================================================
# # AUTH GUARD
# # =====================================================
# if not st.session_state.get("authenticated"):
#     st.switch_page("pages/Login.py")

# enforce_session_timeout()
# apply_theme()
# top_nav(current_page="documents")
# st.markdown("---")

# # Header (logout)
# h1, h2 = st.columns([6, 1])
# with h2:
#     if st.button("🚪 Logout"):
#         logout()

# user = st.session_state.get("user", {})
# is_admin = (user.get("role") == "Admin")

# ensure_base()

# st.markdown("## 📂 Documents")

# # =====================================================
# # GLOBAL TOGGLE (Backend vs Local)
# # =====================================================
# use_backend = st.toggle("Use Backend APIs (FastAPI)", value=True)

# # =====================================================
# # SESSION STATE
# # =====================================================
# if "doc_category" not in st.session_state:
#     st.session_state.doc_category = TOP_CATEGORIES[0] if TOP_CATEGORIES else "Projects"

# if "current_folder" not in st.session_state:
#     st.session_state.current_folder = None  # relative folder path for backend; folder name for local

# if "current_project" not in st.session_state:
#     st.session_state.current_project = None  # only used for Projects

# # =====================================================
# # CATEGORY SELECTOR
# # =====================================================
# doc_category = st.selectbox(
#     "Document Category",
#     TOP_CATEGORIES,
#     index=TOP_CATEGORIES.index(st.session_state.doc_category),
#     key="doc_category_select",
# )

# # Reset selection on category change
# if doc_category != st.session_state.doc_category:
#     st.session_state.doc_category = doc_category
#     st.session_state.current_folder = None
#     st.session_state.current_project = None
#     st.rerun()

# st.caption(f"Logged in as **{user.get('name', 'User')}** | Role: **{user.get('role', 'Employee')}**")
# st.markdown("---")

# # Local base path (only used when use_backend=False)
# base_path = os.path.join("documents", "uploads", st.session_state.doc_category)

# # =====================================================
# # CREATE SECTION (Top)
# # =====================================================
# st.markdown("### 🏗 Create")

# if st.session_state.doc_category == "Projects":
#     with st.form("create_project"):
#         project_name = st.text_input("Project Name", placeholder="e.g., SAB")
#         submitted = st.form_submit_button("Create Project")
#         if submitted:
#             if not project_name.strip():
#                 st.error("Please enter a project name.")
#             else:
#                 if use_backend:
#                     # Create base project folder in backend
#                     api_create_folder("Projects", project_name.strip())
#                 else:
#                     # Local project template structure
#                     create_project_structure(project_name.strip())
#                 st.success("Project created.")
#                 st.rerun()
# else:
#     with st.form("create_folder"):
#         folder_name = st.text_input("Folder Name", placeholder="e.g., Framework, Reports, Runbooks")
#         submitted = st.form_submit_button("Create Folder")
#         if submitted:
#             if not folder_name.strip():
#                 st.error("Please enter a folder name.")
#             else:
#                 if use_backend:
#                     api_create_folder(st.session_state.doc_category, folder_name.strip())
#                 else:
#                     create_folder(os.path.join(base_path, folder_name.strip()))
#                 st.success("Folder created.")
#                 st.rerun()

# st.markdown("---")

# # =====================================================
# # BREADCRUMB
# # =====================================================
# def breadcrumb(category: str, folder: str | None):
#     if folder:
#         st.markdown(f"**📍 Documents  >  {category}  >  {folder}**")
#     else:
#         st.markdown(f"**📍 Documents  >  {category}**")

# # =====================================================
# # MAIN LAYOUT
# # =====================================================
# left, right = st.columns([2, 4], gap="large")

# # ---------------- LEFT: FOLDERS ----------------
# with left:
#     st.markdown("### 📁 Folders")

#     # ---------------- Projects Mode ----------------
#     if st.session_state.doc_category == "Projects":
#         # Project list
#         if use_backend:
#             projects = api_list_folders("Projects")
#         else:
#             projects = list_folders(os.path.join("documents", "uploads", "Projects"))

#         if not projects:
#             st.info("No projects available. Create one above.")
#             st.session_state.current_project = None
#             st.session_state.current_folder = None
#         else:
#             selected_project = st.selectbox(
#                 "Select Project",
#                 ["(select)"] + projects,
#                 key="project_select",
#             )

#             # IMPORTANT: persist project selection
#             if selected_project == "(select)":
#                 st.session_state.current_project = None
#                 st.session_state.current_folder = None
#             else:
#                 st.session_state.current_project = selected_project

#             # Create subfolder + list subfolders only if project selected
#             if st.session_state.current_project:
#                 st.markdown("### ➕ Create Subfolder")

#                 sub_col1, sub_col2 = st.columns([3, 1])
#                 with sub_col1:
#                     new_subfolder = st.text_input(
#                         "Folder name",
#                         placeholder="e.g., BRD, FRD, Automation, Reports, MoM",
#                         key="new_project_subfolder",
#                     )
#                 with sub_col2:
#                     create_sub = st.button("Create", use_container_width=True, key="create_sub_btn")

#                 if create_sub:
#                     if not new_subfolder.strip():
#                         st.error("Please enter folder name.")
#                     else:
#                         try:
#                             if use_backend:
#                                 rel_path = f"{st.session_state.current_project}/{new_subfolder.strip()}"
#                                 api_create_folder("Projects", rel_path)
#                             else:
#                                 local_proj_base = os.path.join("documents", "uploads", "Projects", st.session_state.current_project)
#                                 create_folder(os.path.join(local_proj_base, new_subfolder.strip()))
#                             st.success(f"Created folder: {new_subfolder.strip()}")
#                             st.rerun()
#                         except Exception as e:
#                             st.error(f"Failed to create folder: {e}")

#                 st.markdown("### 📂 Project Subfolders")

#                 # Load children
#                 subfolders = []
#                 try:
#                     if use_backend:
#                         subfolders = api_list_children("Projects", st.session_state.current_project)
#                     else:
#                         local_proj_base = os.path.join("documents", "uploads", "Projects", st.session_state.current_project)
#                         subfolders = list_folders(local_proj_base)
#                 except Exception as e:
#                     st.warning(f"Could not load subfolders: {e}")

#                 if not subfolders:
#                     st.info("No subfolders yet. Create one above.")
#                     st.session_state.current_folder = None
#                 else:
#                     selected_sub = st.selectbox(
#                         "Select Subfolder",
#                         ["(select)"] + subfolders,
#                         key="project_subfolder_select",
#                     )
#                     if selected_sub == "(select)":
#                         st.session_state.current_folder = None
#                     else:
#                         # current_folder becomes relative path for backend: "SAB/BRD"
#                         st.session_state.current_folder = f"{st.session_state.current_project}/{selected_sub}"

#                 # Admin delete project (optional)
#                 if is_admin and st.session_state.current_project:
#                     with st.popover("🗑 Delete Project"):
#                         st.warning(
#                             f"Delete project **{st.session_state.current_project}**?\n\n"
#                             "All subfolders and documents will be removed."
#                         )
#                         c1, c2 = st.columns(2)
#                         with c1:
#                             st.button("❌ Cancel", use_container_width=True, key="cancel_del_project")
#                         with c2:
#                             if st.button("🗑 Confirm Delete", type="primary", use_container_width=True, key="confirm_del_project"):
#                                 try:
#                                     if use_backend:
#                                         api_delete_folder("Projects", st.session_state.current_project)
#                                     else:
#                                         delete_folder(os.path.join("documents", "uploads", "Projects", st.session_state.current_project))
#                                     st.success("Project deleted.")
#                                     st.session_state.current_project = None
#                                     st.session_state.current_folder = None
#                                     st.rerun()
#                                 except Exception as e:
#                                     st.error(f"Delete failed: {e}")

#     # ---------------- Non-Projects Mode ----------------
#     else:
#         if use_backend:
#             folders = api_list_folders(st.session_state.doc_category)
#         else:
#             folders = list_folders(base_path)

#         if not folders:
#             st.info("No folders available. Create one above.")
#             st.session_state.current_folder = None
#         else:
#             selected = st.selectbox(
#                 "Select Folder",
#                 ["(select)"] + folders,
#                 key=f"folder_select_{st.session_state.doc_category}",
#             )
#             st.session_state.current_folder = None if selected == "(select)" else selected

#         # Admin delete folder
#         if is_admin and st.session_state.current_folder:
#             with st.popover("🗑 Delete Folder"):
#                 st.warning(
#                     f"Delete folder **{st.session_state.current_folder}**?\n\n"
#                     "All documents inside will be removed."
#                 )
#                 c1, c2 = st.columns(2)
#                 with c1:
#                     st.button("❌ Cancel", use_container_width=True, key="cancel_del_folder")
#                 with c2:
#                     if st.button("🗑 Confirm Delete", type="primary", use_container_width=True, key="confirm_del_folder"):
#                         try:
#                             if use_backend:
#                                 api_delete_folder(st.session_state.doc_category, st.session_state.current_folder)
#                             else:
#                                 delete_folder(os.path.join(base_path, st.session_state.current_folder))
#                             st.success("Folder deleted.")
#                             st.session_state.current_folder = None
#                             st.rerun()
#                         except Exception as e:
#                             st.error(f"Delete failed: {e}")

# # ---------------- RIGHT: CONTENT ----------------
# with right:
#     breadcrumb(st.session_state.doc_category, st.session_state.current_folder)

#     if not st.session_state.current_folder:
#         st.info("Select a folder on the left to view/upload documents.")
#     else:
#         # Resolve "category + folder"
#         category = st.session_state.doc_category
#         folder = st.session_state.current_folder  # for Projects (backend): "SAB/BRD" ; for non-project: "Runbooks"

#         # ---------- Upload ----------
#         st.markdown("### ⬆ Upload Document")
#         up_file = st.file_uploader(
#             "Choose file",
#             type=["pdf", "docx", "xlsx", "pptx"],
#             key="doc_uploader",
#         )

#         if st.button("Upload", type="primary", key="upload_btn"):
#             if not up_file:
#                 st.error("Please choose a file.")
#             else:
#                 try:
#                     if use_backend:
#                         api_upload_document(category, folder, up_file)
#                     else:
#                         current_path = os.path.join(base_path, folder)
#                         save_file_to_folder(up_file, current_path)
#                     st.success("Uploaded successfully.")
#                     st.rerun()
#                 except Exception as e:
#                     st.error(f"Upload failed: {e}")

#         st.markdown("---")

#         # ---------- Search ----------
#         search = st.text_input("🔎 Search within this folder", placeholder="Type file name...").strip().lower()

#         # ---------- List Documents ----------
#         st.markdown("### 📄 Documents")

#         try:
#             if use_backend:
#                 all_files = api_list_documents(category, folder)
#             else:
#                 current_path = os.path.join(base_path, folder)
#                 all_files = list_files(current_path)

#             files = [f for f in all_files if (search in f.lower())] if search else all_files

#             if not files:
#                 st.info("No documents found." if search else "No documents in this folder yet.")
#             else:
#                 for fname in files:
#                     row1, row2, row3 = st.columns([6, 2, 1])

#                     with row1:
#                         st.write(f"📄 {fname}")

#                     with row2:
#                         if use_backend:
#                             data = api_download_bytes(category, folder, fname)
#                         else:
#                             fpath = os.path.join(base_path, folder, fname)
#                             data = get_file_bytes(fpath)

#                         st.download_button(
#                             "⬇ Download",
#                             data=data,
#                             file_name=fname,
#                             mime="application/octet-stream",
#                             key=f"dl_{category}_{folder}_{fname}",
#                             use_container_width=True,
#                         )

#                     with row3:
#                         if is_admin:
#                             with st.popover("🗑", use_container_width=True):
#                                 st.warning(f"Delete **{fname}**?")
#                                 c1, c2 = st.columns(2)
#                                 with c1:
#                                     st.button("Cancel", use_container_width=True, key=f"cancel_{category}_{folder}_{fname}")
#                                 with c2:
#                                     if st.button("Delete", type="primary", use_container_width=True, key=f"confirm_{category}_{folder}_{fname}"):
#                                         try:
#                                             if use_backend:
#                                                 api_delete_document(category, folder, fname)
#                                             else:
#                                                 fpath = os.path.join(base_path, folder, fname)
#                                                 delete_file(fpath)
#                                             st.success("Deleted.")
#                                             st.rerun()
#                                         except Exception as e:
#                                             st.error(f"Delete failed: {e}")
#                         else:
#                             st.button("🗑", disabled=True, use_container_width=True, key=f"del_disabled_{category}_{folder}_{fname}")

#         except Exception as e:
#             st.error(f"Failed to load documents: {e}")
