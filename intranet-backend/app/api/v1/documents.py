from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from app.services.document_service import list_files, save_upload, get_file_path, delete_file

router = APIRouter(prefix="/documents")

@router.get("/")
def get_documents(category: str, folder: str):
    return {"category": category, "folder": folder, "files": list_files(category, folder)}

@router.post("/upload")
def upload_document(category: str, folder: str, file: UploadFile = File(...)):
    try:
        saved = save_upload(category, folder, file)
        return {"message": "Uploaded", "path": saved, "filename": file.filename}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/download")
def download_document(category: str, folder: str, filename: str):
    p = get_file_path(category, folder, filename)
    if not p.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(path=str(p), filename=p.name)

@router.delete("/")
def remove_document(category: str, folder: str, filename: str):
    p = get_file_path(category, folder, filename)
    if not p.exists():
        raise HTTPException(status_code=404, detail="File not found")
    delete_file(category, folder, filename)
    return {"message": "Deleted"}
