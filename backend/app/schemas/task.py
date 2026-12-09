from typing import List, Optional
from datetime import datetime, date
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserResponse

class MilestoneCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: Optional[str] = None
    planned_date: date

class MilestoneUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    planned_date: Optional[date] = None
    actual_completion_date: Optional[date] = None
    status: Optional[str] = None
    progress: Optional[float] = None

class MilestoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    title: str
    description: Optional[str] = None
    planned_date: date
    actual_completion_date: Optional[date] = None
    status: str
    progress: float
    created_at: datetime
    updated_at: datetime

class TaskCommentCreate(BaseModel):
    content: str = Field(..., min_length=1)

class TaskCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    content: str
    created_at: datetime
    user: Optional[UserResponse] = None

class TaskCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: Optional[str] = None
    milestone_id: Optional[str] = None
    assigned_user_id: Optional[str] = None
    priority: Optional[str] = "MEDIUM"
    status: Optional[str] = "TODO"
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = 0.0

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    milestone_id: Optional[str] = None
    assigned_user_id: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    completion_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None

class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    milestone_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    priority: str
    status: str
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    completion_date: Optional[date] = None
    estimated_hours: float
    actual_hours: float
    creator: Optional[UserResponse] = None
    assigned_user: Optional[UserResponse] = None
    milestone: Optional[MilestoneResponse] = None
    comments: List[TaskCommentResponse] = []
    created_at: datetime
    updated_at: datetime
