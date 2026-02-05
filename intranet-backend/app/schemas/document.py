from pydantic import BaseModel

class DocumentRef(BaseModel):
    category: str
    folder: str
    filename: str
