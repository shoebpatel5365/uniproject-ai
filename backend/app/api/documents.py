from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user, verify_project_membership
from app.models.user import User
from app.models.project import Project
from app.models.document import Document
from app.schemas.document import DocumentResponse
from app.services.document_service import list_project_documents, save_uploaded_document, get_document_for_download

router = APIRouter(tags=["Document Management"])


@router.get("/projects/{id}/documents", response_model=List[DocumentResponse])
async def get_documents(
    id: str,
    folder: Optional[str] = None,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await list_project_documents(db, id, folder)


@router.post("/projects/{id}/documents", response_model=DocumentResponse)
async def upload_document(
    id: str,
    title: str = Form(...),
    folder: str = Form("Other"),
    file: UploadFile = File(...),
    project: Project = Depends(verify_project_membership),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await save_uploaded_document(db, id, title, folder, file, current_user)


@router.get("/documents/{doc_id}/download")
async def download_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    file_path, file_name, media_type = await get_document_for_download(db, doc_id, current_user)

    # If it's a Supabase URL, redirect the browser directly to Supabase storage
    if file_path.startswith("http"):
        return RedirectResponse(url=file_path, status_code=302)

    # Otherwise stream from local disk
    return FileResponse(
        path=file_path,
        filename=file_name,
        media_type=media_type
    )
