import os
import streamlit as st

from utils.ui import apply_theme
from utils.nav import top_nav
from auth.session_timeout import enforce_session_timeout
from auth.logout import logout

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
