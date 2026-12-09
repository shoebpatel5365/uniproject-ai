from typing import List, Optional, Any, Dict
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.schemas.user import UserResponse, DepartmentResponse, AcademicYearResponse

class ProjectMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    role: str # LEADER, MEMBER, SUPERVISOR
    joined_at: datetime
    user: Optional[UserResponse] = None

class ProjectMemberAdd(BaseModel):
    identifier: str  # Accepts Email, Student Roll/ID Number, or User UUID
    role: Optional[str] = "MEMBER"


class ProjectGroupResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    leader_id: str
    leader: Optional[UserResponse] = None

class ProjectInvitationCreate(BaseModel):
    student_id: Optional[str] = None
    identifier: Optional[str] = None  # Accepts Email, Student Roll/ID Number, or User UUID

class ProjectInvitationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    status: str
    created_at: datetime
    invited_by: Optional[UserResponse] = None
    student: Optional[UserResponse] = None

class ProjectEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: str
    description: str
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime
    actor: Optional[UserResponse] = None

class ProjectRiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    severity: str
    status: str
    mitigation_plan: Optional[str] = None
    created_at: datetime

class ProjectHealthResponse(BaseModel):
    overall_score: float
    task_score: float
    milestone_score: float
    report_score: float
    activity_score: float
    overdue_tasks_count: int
    total_tasks: int
    completed_tasks: int
    total_milestones: int
    completed_milestones: int
    submitted_reports_count: int

class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    proposal_id: Optional[str] = None
    title: str
    description: str
    status: str
    health_score: float
    teacher_id: str
    teacher: Optional[UserResponse] = None
    department: Optional[DepartmentResponse] = None
    academic_year: Optional[AcademicYearResponse] = None
    group: Optional[ProjectGroupResponse] = None
    members: List[ProjectMemberResponse] = []
    created_at: datetime
    updated_at: datetime

class ProjectBroadcastRequest(BaseModel):
    title: str
    message: str
    broadcast_type: Optional[str] = "SUPERVISOR_REMINDER"  # SUPERVISOR_ASSIGNED, SUPERVISOR_REMINDER, GENERAL_NOTICE

class ProjectBroadcastResponse(BaseModel):
    success: bool
    message: str
    notified_students_count: int
    recipients: List[str]

