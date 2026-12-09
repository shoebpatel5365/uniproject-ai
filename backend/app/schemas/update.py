from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserResponse

class WeeklyUpdateCommentCreate(BaseModel):
    comment: str = Field(..., min_length=1)

class WeeklyUpdateCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    weekly_update_id: str
    comment: str
    created_at: datetime
    user: Optional[UserResponse] = None

class WeeklyUpdateCreate(BaseModel):
    week_number: int = Field(..., ge=1, le=52)
    completed_work: str = Field(..., min_length=10)
    current_work: str = Field(..., min_length=10)
    problems: Optional[str] = None
    blockers: Optional[str] = None
    next_week_plan: str = Field(..., min_length=10)
    evidence: Optional[str] = None
    notes: Optional[str] = None

class WeeklyUpdateReviewRequest(BaseModel):
    decision: str = Field(..., pattern="^(APPROVED|CHANGES_REQUESTED)$")
    comment: str = Field(..., min_length=3)

class WeeklyUpdateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    week_number: int
    completed_work: str
    current_work: str
    problems: Optional[str] = None
    blockers: Optional[str] = None
    next_week_plan: str
    evidence: Optional[str] = None
    notes: Optional[str] = None
    status: str
    submitted_by: Optional[UserResponse] = None
    comments: List[WeeklyUpdateCommentResponse] = []
    created_at: datetime
    updated_at: datetime

class SubmissionFeedbackResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    feedback_text: str
    grade: Optional[str] = None
    teacher: Optional[UserResponse] = None
    created_at: datetime

class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    title: str
    description: Optional[str] = None
    file_path: Optional[str] = None
    status: str
    submitted_by: Optional[UserResponse] = None
    feedback: List[SubmissionFeedbackResponse] = []
    created_at: datetime
