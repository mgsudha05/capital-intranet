from fastapi import APIRouter, Query
from app.core.config import UPLOAD_BASE
import os


from app.services.folder_service import safe_join, list_folders, list_files

router = APIRouter(prefix="/api/v1/search", tags=["Search"])

base = UPLOAD_BASE
projects_dir = os.path.join(base, "Projects")


print("SEARCH BASE =", UPLOAD_BASE)
print("PROJECTS DIR EXISTS =", os.path.exists(os.path.join(UPLOAD_BASE, "Projects")))

print("SEARCH BASE =", UPLOAD_BASE)
projects_dir = os.path.join(UPLOAD_BASE, "Projects")
print("PROJECTS DIR =", projects_dir, "exists =", os.path.isdir(projects_dir))

# show exactly what folders/files exist
print("PROJECTS DIR LIST =", os.listdir(projects_dir))

# walk and show files
for root, dirs, files in os.walk(projects_dir):
    if files:
        print("FOUND FILES IN:", root, "=>", files)



def docs_base_dir() -> str:
  
    # search.py is at: app/api/v1/search.py
    # go up 3 levels -> intranet-backend/
    backend_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
    return os.path.join(backend_root, "documents", "uploads")



# app/api/v1/search.py

@router.get("")
def search_documents(
    q: str = Query(..., min_length=1),
    scope: str = Query("all"),              # all | project
    category: str = Query("Projects"),      # only Projects for now
    project: str | None = Query(None),      # required when scope=project
):
    q = q.strip().lower()

    base = UPLOAD_BASE
    projects_dir = os.path.join(base, "Projects")

    results = []

    # Decide where to search
    if scope == "project":
        if not project:
            return {"query": q, "scope": scope, "category": category, "count": 0, "results": []}
        search_root = os.path.join(projects_dir, project)
        if not os.path.isdir(search_root):
            return {"query": q, "scope": scope, "category": category, "count": 0, "results": []}
    else:
        search_root = projects_dir

    # Walk all files
    for root, _, files in os.walk(search_root):
        for fname in files:
            if q in fname.lower():
                full_path = os.path.join(root, fname)

                # Build relative path under Projects
                rel_under_projects = os.path.relpath(full_path, projects_dir)
                parts = rel_under_projects.split(os.sep)

                # ✅ Handle ALL shapes:
                # 1 part  => Projects/<file>
                # 2 parts => Projects/<project>/<file>
                # 3+      => Projects/<project>/<folder>/.../<file>
                if len(parts) == 1:
                    proj = "(projects-root)"
                    folder = "(root)"
                elif len(parts) == 2:
                    proj = parts[0]
                    folder = "(root)"
                else:
                    proj = parts[0]
                    folder = parts[1]

                results.append({
                    "project": proj,
                    "folder": folder,
                    "filename": fname,
                    "path": rel_under_projects.replace("\\", "/")  # nice for UI
                })

    return {
        "query": q,
        "scope": scope,
        "category": category,
        "count": len(results),
        "results": results
    }
