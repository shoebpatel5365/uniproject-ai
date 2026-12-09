from typing import List, Optional, Any
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserResponse, DepartmentResponse

class ProposalBase(BaseModel):
    title: str = Field(..., min_length=5, max_length=255)
    abstract: str = Field(..., min_length=20)
    problem_statement: str = Field(..., min_length=20)
    proposed_solution: str = Field(..., min_length=20)
    objectives: List[str] = Field(default_factory=list)
    technologies: List[str] = Field(default_factory=list)
    expected_outcome: str
    innovation: Optional[str] = None
    estimated_duration: Optional[str] = "6 Months"
    required_resources: Optional[str] = None
    category: Optional[str] = "Computer Science"
    department_id: Optional[str] = None
    preferred_teacher_id: Optional[str] = None
    alternative_teacher_id: Optional[str] = None

class ProposalCreate(ProposalBase):
    pass

class ProposalUpdate(BaseModel):
    title: Optional[str] = None
    abstract: Optional[str] = None
    problem_statement: Optional[str] = None
    proposed_solution: Optional[str] = None
    objectives: Optional[List[str]] = None
    technologies: Optional[List[str]] = None
    expected_outcome: Optional[str] = None
    innovation: Optional[str] = None
    estimated_duration: Optional[str] = None
    required_resources: Optional[str] = None
    category: Optional[str] = None
    department_id: Optional[str] = None
    preferred_teacher_id: Optional[str] = None
    alternative_teacher_id: Optional[str] = None

class ProposalReviewRequest(BaseModel):
    decision: str = Field(..., pattern="^(APPROVED|REJECTED|REVISION_REQUESTED)$")
    comments: str = Field(..., min_length=5)

class ProposalReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    decision: str
    comments: str
    reviewer: Optional[UserResponse] = None
    created_at: datetime

class ProposalHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: str
    previous_status: Optional[str] = None
    new_status: str
    actor: Optional[UserResponse] = None
    created_at: datetime

class ProposalResponse(ProposalBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: str
    student: Optional[UserResponse] = None
    preferred_teacher: Optional[UserResponse] = None
    alternative_teacher: Optional[UserResponse] = None
    department: Optional[DepartmentResponse] = None
    reviews: List[ProposalReviewResponse] = []
    history: List[ProposalHistoryResponse] = []
    created_at: datetime
    updated_at: datetime
