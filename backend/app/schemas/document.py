from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserResponse

class DocumentCommentCreate(BaseModel):
    comment: str = Field(..., min_length=1)

class DocumentCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_id: str
    comment: str
    created_at: datetime
    user: Optional[UserResponse] = None

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    title: str
    folder: str
    file_name: str
    file_size: int
    mime_type: str
    storage_url: Optional[str] = None   # Supabase public URL (None for local disk)
    version: int
    is_latest: bool
    uploaded_by: Optional[UserResponse] = None
    comments: List[DocumentCommentResponse] = []
    created_at: datetime
