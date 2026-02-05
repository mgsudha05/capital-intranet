from pydantic import BaseModel, Field

class FolderCreate(BaseModel):
    category: str = Field(..., min_length=1)
    path: str = Field(..., min_length=1, description="Relative folder path inside category")
