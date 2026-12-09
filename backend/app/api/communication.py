from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import date

from app.core.database import get_db
from app.api.deps import get_current_user, verify_project_membership
from app.models.user import User
from app.models.project import Project
from app.schemas.communication import (
    ConversationResponse, MessageResponse, MessageCreate,
    MeetingResponse, MeetingCreate, MeetingNoteResponse, ActionItemResponse
)
from app.services.communication_service import (
    get_or_create_project_conversation, list_conversation_messages, post_message,
    list_project_meetings, schedule_meeting, add_meeting_note, add_action_item
)

router = APIRouter(tags=["Communication & Meetings"])

@router.get("/projects/{id}/conversations", response_model=ConversationResponse)
async def get_project_conversation(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await get_or_create_project_conversation(db, id)

@router.get("/conversations/{conv_id}/messages", response_model=List[MessageResponse])
async def get_messages(
    conv_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await list_conversation_messages(db, conv_id)

@router.post("/conversations/{conv_id}/messages", response_model=MessageResponse)
async def send_new_message(
    conv_id: str,
    data: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await post_message(db, conv_id, data.content, current_user)

@router.get("/projects/{id}/meetings", response_model=List[MeetingResponse])
async def get_meetings(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await list_project_meetings(db, id)

@router.post("/projects/{id}/meetings", response_model=MeetingResponse)
async def create_meeting(
    id: str,
    data: MeetingCreate,
    project: Project = Depends(verify_project_membership),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await schedule_meeting(db, id, data, current_user)

@router.post("/meetings/{meeting_id}/notes", response_model=MeetingNoteResponse)
async def add_notes_to_meeting(
    meeting_id: str,
    notes: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await add_meeting_note(db, meeting_id, notes, current_user)

@router.post("/meetings/{meeting_id}/actions", response_model=ActionItemResponse)
async def add_action_to_meeting(
    meeting_id: str,
    description: str,
    assigned_to_id: Optional[str] = None,
    due_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await add_action_item(db, meeting_id, description, assigned_to_id, due_date)
