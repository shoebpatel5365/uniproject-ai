import os
import uuid
import aiofiles
from typing import List, Optional, Tuple
from datetime import datetime, timezone
from fastapi import UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.exceptions import NotFoundException, ForbiddenException, ValidationException
from app.core.supabase import get_supabase_client, is_supabase_configured
from app.models.user import User
from app.models.project import Project, ProjectMember, ProjectEvent
from app.models.document import Document, DocumentVersion, DocumentComment, DocumentChunk
from app.services.notification_service import create_audit_log

ALLOWED_EXTENSIONS = {
    "pdf", "docx", "txt", "md", "png", "jpg", "jpeg", "zip", "csv", "json", "pptx", "xlsx"
}

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "text/markdown",
    "image/png",
    "image/jpeg",
    "application/zip",
    "text/csv",
    "application/json"
}


async def list_project_documents(
    db: AsyncSession,
    project_id: str,
    folder: Optional[str] = None
) -> List[Document]:
    stmt = (
        select(Document)
        .options(
            selectinload(Document.uploaded_by),
            selectinload(Document.comments).selectinload(DocumentComment.user)
        )
        .where(Document.project_id == project_id, Document.is_latest == True)
    )
    if folder:
        stmt = stmt.where(Document.folder == folder)

    stmt = stmt.order_by(Document.created_at.desc())
    res = await db.execute(stmt)
    return list(res.scalars().all())


async def save_uploaded_document(
    db: AsyncSession,
    project_id: str,
    title: str,
    folder: str,
    file: UploadFile,
    uploader: User
) -> Document:
    # 1. Validate file extension
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationException(f"File extension '{ext}' is not permitted.")

    # 2. Read content & validate size
    content = await file.read()
    file_size = len(content)
    if file_size > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise ValidationException(f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_MB}MB.")

    # 3. Generate a safe unique storage path
    unique_name = f"{project_id}/{uuid.uuid4().hex}_{file.filename}"
    storage_path = unique_name  # used as the key in Supabase or local path

    # 4a. Upload to Supabase Storage (if configured)
    public_url: Optional[str] = None
    if is_supabase_configured():
        try:
            sb = get_supabase_client()
            res = sb.storage.from_(settings.SUPABASE_BUCKET).upload(
                path=unique_name,
                file=content,
                file_options={"content-type": file.content_type or "application/octet-stream"}
            )
            # Build public URL for direct download
            public_url_res = sb.storage.from_(settings.SUPABASE_BUCKET).get_public_url(unique_name)
            public_url = public_url_res
        except Exception as e:
            # Graceful fallback to local disk if Supabase fails
            public_url = None

    # 4b. Fallback: save to local disk
    if not is_supabase_configured() or public_url is None:
        os.makedirs(settings.STORAGE_DIR, exist_ok=True)
        local_path = os.path.join(settings.STORAGE_DIR, f"{uuid.uuid4().hex}_{file.filename}")
        with open(local_path, "wb") as f:
            f.write(content)
        storage_path = local_path

    # 5. Persist Document record
    doc = Document(
        project_id=project_id,
        uploaded_by_id=uploader.id,
        title=title,
        folder=folder or "Other",
        file_name=file.filename,
        file_size=file_size,
        mime_type=file.content_type or "application/octet-stream",
        storage_path=storage_path,
        storage_url=public_url,  # Supabase public URL (None if local)
        version=1,
        is_latest=True
    )
    db.add(doc)
    await db.flush()

    # 6. Extract text for RAG if text-based file
    extracted_text = ""
    if ext in ["txt", "md", "csv", "json"]:
        try:
            extracted_text = content.decode("utf-8", errors="ignore")
        except Exception:
            extracted_text = ""

    # Chunk text for AI context window (500 chars, max 20 chunks)
    if extracted_text:
        chunk_size = 500
        chunks = [extracted_text[i:i+chunk_size] for i in range(0, len(extracted_text), chunk_size)]
        for idx, chunk_text in enumerate(chunks[:20]):
            chunk = DocumentChunk(
                document_id=doc.id,
                project_id=project_id,
                chunk_index=idx,
                content=chunk_text,
                token_count=len(chunk_text.split())
            )
            db.add(chunk)

    event = ProjectEvent(
        project_id=project_id,
        actor_id=uploader.id,
        event_type="DOCUMENT_UPLOADED",
        description=f"Document '{doc.title}' uploaded to folder '{doc.folder}' by {uploader.full_name}."
    )
    db.add(event)

    await create_audit_log(
        db=db,
        action="DOCUMENT_UPLOADED",
        resource_type="DOCUMENT",
        resource_id=doc.id,
        user_id=uploader.id,
        metadata_json={"title": doc.title, "filename": doc.file_name}
    )

    await db.commit()
    await db.refresh(doc)
    return doc


async def get_document_download(
    db: AsyncSession,
    doc_id: str,
    user: User
) -> Tuple[Optional[bytes], str, str, Optional[str]]:
    """Returns (content_bytes_or_none, filename, mime_type, redirect_url_or_none).
    If redirect_url is set, caller should redirect. Otherwise stream the bytes."""
    stmt = (
        select(Document)
        .options(selectinload(Document.project).selectinload(Project.members))
        .where(Document.id == doc_id)
    )
    res = await db.execute(stmt)
    doc = res.scalar_one_or_none()
    if not doc:
        raise NotFoundException("Document not found")

    # Access control
    project = doc.project
    role_name = user.role.name if user.role else ""
    if role_name != "ADMIN" and project.teacher_id != user.id:
        if not any(m.user_id == user.id for m in project.members):
            raise ForbiddenException("You do not have access to this document")

    # If Supabase Storage — return the public URL for redirect
    if doc.storage_url:
        return None, doc.file_name, doc.mime_type, doc.storage_url

    # Fallback: stream from local disk
    if not os.path.exists(doc.storage_path):
        raise NotFoundException("File missing from storage")

    with open(doc.storage_path, "rb") as f:
        content = f.read()

    return content, doc.file_name, doc.mime_type, None


# Keep legacy signature for the router (storage_path, filename, mime_type)
async def get_document_for_download(db: AsyncSession, doc_id: str, user: User) -> Tuple[str, str, str]:
    """Legacy function for local disk downloads."""
    stmt = (
        select(Document)
        .options(selectinload(Document.project).selectinload(Project.members))
        .where(Document.id == doc_id)
    )
    res = await db.execute(stmt)
    doc = res.scalar_one_or_none()
    if not doc:
        raise NotFoundException("Document not found")

    project = doc.project
    role_name = user.role.name if user.role else ""
    if role_name != "ADMIN" and project.teacher_id != user.id:
        if not any(m.user_id == user.id for m in project.members):
            raise ForbiddenException("You do not have access to this document")

    # Supabase: return the public URL in place of storage_path
    if doc.storage_url:
        return doc.storage_url, doc.file_name, doc.mime_type

    if not os.path.exists(doc.storage_path):
        raise NotFoundException("File missing from storage")

    return doc.storage_path, doc.file_name, doc.mime_type
