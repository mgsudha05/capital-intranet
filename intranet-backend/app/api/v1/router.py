from fastapi import APIRouter
from app.api.v1.folders import router as folders_router
from app.api.v1.documents import router as documents_router
#from app.api.v1.documents_folders import router as documents_folders_router

api_router = APIRouter()

@api_router.get("/ping")
def ping():
    return {"message": "pong"}

api_router.include_router(folders_router)
api_router.include_router(documents_router)

api_router.include_router(documents_router, tags=["Documents"])


#api_router.include_router(documents_folders_router)
