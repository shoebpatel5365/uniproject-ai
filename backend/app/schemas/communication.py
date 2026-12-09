from typing import List, Optional
from datetime import datetime, date
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserResponse

class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1)

class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    conversation_id: str
    content: str
    is_edited: bool
    created_at: datetime
    sender: Optional[UserResponse] = None

class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: Optional[str] = None
    type: str
    title: Optional[str] = None
    messages: List[MessageResponse] = []
    created_at: datetime

class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: Optional[str] = None
    title: str
    message: str
    type: str
    link: Optional[str] = None
    is_read: bool
    created_at: datetime

class ActionItemCreate(BaseModel):
    description: str = Field(..., min_length=2)
    assigned_to_id: Optional[str] = None
    due_date: Optional[date] = None

class ActionItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: str
    is_completed: bool
    due_date: Optional[date] = None
    assigned_to: Optional[UserResponse] = None

class MeetingNoteCreate(BaseModel):
    notes: str = Field(..., min_length=1)

class MeetingNoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    notes: str
    created_at: datetime
    author: Optional[UserResponse] = None

class MeetingCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    date: date
    start_time: str = Field(..., pattern=r"^\d{2}:\d{2}$") # e.g. 10:00
    end_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")   # e.g. 11:00
    location: Optional[str] = "Online / Room 302"
    agenda: Optional[str] = None

class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    agenda: Optional[str] = None
    status: Optional[str] = None

class MeetingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    title: str
    date: date
    start_time: str
    end_time: str
    location: str
    agenda: Optional[str] = None
    status: str
    organizer: Optional[UserResponse] = None
    notes: List[MeetingNoteResponse] = []
    action_items: List[ActionItemResponse] = []
    created_at: datetime
