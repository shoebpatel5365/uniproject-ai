from typing import List, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundException, ForbiddenException
from app.models.user import User
from app.models.project import Project, ProjectMember, ProjectEvent
from app.models.communication import Conversation, ConversationMember, Message, Meeting, MeetingParticipant, MeetingNote, ActionItem
from app.schemas.communication import MeetingCreate, MeetingUpdate
from app.websocket.manager import socket_manager
from app.services.notification_service import create_notification

async def get_or_create_project_conversation(db: AsyncSession, project_id: str) -> Conversation:
    stmt = (
        select(Conversation)
        .options(
            selectinload(Conversation.messages).selectinload(Message.sender)
        )
        .where(Conversation.project_id == project_id, Conversation.type == "PROJECT")
    )
    res = await db.execute(stmt)
    conv = res.scalar_one_or_none()

    if not conv:
        conv = Conversation(
            project_id=project_id,
            type="PROJECT",
            title="Project Team Channel"
        )
        db.add(conv)
        await db.commit()
        await db.refresh(conv)

    return conv

async def list_conversation_messages(db: AsyncSession, conversation_id: str) -> List[Message]:
    stmt = (
        select(Message)
        .options(selectinload(Message.sender))
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

async def post_message(
    db: AsyncSession,
    conversation_id: str,
    content: str,
    sender: User
) -> Message:
    conv_stmt = select(Conversation).where(Conversation.id == conversation_id)
    conv_res = await db.execute(conv_stmt)
    conv = conv_res.scalar_one_or_none()
    if not conv:
        raise NotFoundException("Conversation not found")

    message = Message(
        conversation_id=conversation_id,
        sender_id=sender.id,
        content=content
    )
    db.add(message)
    await db.commit()
    await db.refresh(message)

    # Broadcast via WebSocket
    payload = {
        "type": "NEW_MESSAGE",
        "message": {
            "id": message.id,
            "conversation_id": conversation_id,
            "content": message.content,
            "is_edited": message.is_edited,
            "created_at": message.created_at.isoformat(),
            "sender": {
                "id": sender.id,
                "full_name": sender.full_name,
                "email": sender.email
            }
        }
    }
    await socket_manager.broadcast_to_conversation(conversation_id, payload)
    if conv.project_id:
        await socket_manager.broadcast_to_project(conv.project_id, payload)

    return message

async def list_project_meetings(db: AsyncSession, project_id: str) -> List[Meeting]:
    stmt = (
        select(Meeting)
        .options(
            selectinload(Meeting.organizer),
            selectinload(Meeting.notes).selectinload(MeetingNote.author),
            selectinload(Meeting.action_items).selectinload(ActionItem.assigned_to)
        )
        .where(Meeting.project_id == project_id)
        .order_by(Meeting.date.desc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

async def schedule_meeting(
    db: AsyncSession,
    project_id: str,
    data: MeetingCreate,
    organizer: User
) -> Meeting:
    p_stmt = select(Project).options(selectinload(Project.members)).where(Project.id == project_id)
    p_res = await db.execute(p_stmt)
    project = p_res.scalar_one_or_none()
    if not project:
        raise NotFoundException("Project not found")

    meeting = Meeting(
        project_id=project_id,
        organizer_id=organizer.id,
        title=data.title,
        date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        location=data.location or "Online / Room 302",
        agenda=data.agenda,
        status="SCHEDULED"
    )
    db.add(meeting)
    await db.flush()

    # Add participants & notifications
    for m in project.members:
        db.add(MeetingParticipant(meeting_id=meeting.id, user_id=m.user_id))
        if m.user_id != organizer.id:
            await create_notification(
                db=db,
                user_id=m.user_id,
                project_id=project_id,
                title="New Meeting Scheduled",
                message=f"{organizer.full_name} scheduled '{meeting.title}' on {meeting.date} at {meeting.start_time}.",
                notification_type="MEETING_SCHEDULED",
                link=f"/projects/{project_id}/meetings"
            )

    event = ProjectEvent(
        project_id=project_id,
        actor_id=organizer.id,
        event_type="MEETING_SCHEDULED",
        description=f"Meeting '{meeting.title}' scheduled for {meeting.date} ({meeting.start_time}-{meeting.end_time})."
    )
    db.add(event)

    await db.commit()
    await db.refresh(meeting)
    return meeting

async def add_meeting_note(db: AsyncSession, meeting_id: str, notes: str, author: User) -> MeetingNote:
    note = MeetingNote(
        meeting_id=meeting_id,
        author_id=author.id,
        notes=notes
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return note

async def add_action_item(
    db: AsyncSession,
    meeting_id: str,
    description: str,
    assigned_to_id: Optional[str],
    due_date: Optional[any]
) -> ActionItem:
    item = ActionItem(
        meeting_id=meeting_id,
        description=description,
        assigned_to_id=assigned_to_id,
        due_date=due_date,
        is_completed=False
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item
