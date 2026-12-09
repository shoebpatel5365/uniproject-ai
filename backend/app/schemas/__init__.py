from app.schemas.auth import TokenResponse, LoginRequest, RegisterRequest, RefreshTokenRequest, ChangePasswordRequest
from app.schemas.user import UserResponse, RoleResponse, DepartmentResponse, AcademicYearResponse, StudentProfileResponse, TeacherProfileResponse
from app.schemas.proposal import ProposalCreate, ProposalUpdate, ProposalReviewRequest, ProposalReviewResponse, ProposalHistoryResponse, ProposalResponse
from app.schemas.project import ProjectResponse, ProjectMemberResponse, ProjectGroupResponse, ProjectInvitationCreate, ProjectInvitationResponse, ProjectEventResponse, ProjectRiskResponse, ProjectHealthResponse
from app.schemas.task import MilestoneCreate, MilestoneUpdate, MilestoneResponse, TaskCreate, TaskUpdate, TaskResponse, TaskCommentCreate, TaskCommentResponse
from app.schemas.update import WeeklyUpdateCreate, WeeklyUpdateReviewRequest, WeeklyUpdateResponse, WeeklyUpdateCommentCreate, WeeklyUpdateCommentResponse, SubmissionResponse, SubmissionFeedbackResponse
from app.schemas.document import DocumentResponse, DocumentCommentCreate, DocumentCommentResponse
from app.schemas.communication import MessageCreate, MessageResponse, ConversationResponse, NotificationResponse, MeetingCreate, MeetingUpdate, MeetingResponse, ActionItemCreate, ActionItemResponse, MeetingNoteCreate, MeetingNoteResponse
from app.schemas.ai import AIChatRequest, AIChatResponse, AIChatSource, AIInsightResponse, AIAnalysisResponse, AuditLogResponse, GitHubIntegrationResponse, GitHubActivityResponse

__all__ = [
    "TokenResponse", "LoginRequest", "RegisterRequest", "RefreshTokenRequest", "ChangePasswordRequest",
    "UserResponse", "RoleResponse", "DepartmentResponse", "AcademicYearResponse", "StudentProfileResponse", "TeacherProfileResponse",
    "ProposalCreate", "ProposalUpdate", "ProposalReviewRequest", "ProposalReviewResponse", "ProposalHistoryResponse", "ProposalResponse",
    "ProjectResponse", "ProjectMemberResponse", "ProjectGroupResponse", "ProjectInvitationCreate", "ProjectInvitationResponse", "ProjectEventResponse", "ProjectRiskResponse", "ProjectHealthResponse",
    "MilestoneCreate", "MilestoneUpdate", "MilestoneResponse", "TaskCreate", "TaskUpdate", "TaskResponse", "TaskCommentCreate", "TaskCommentResponse",
    "WeeklyUpdateCreate", "WeeklyUpdateReviewRequest", "WeeklyUpdateResponse", "WeeklyUpdateCommentCreate", "WeeklyUpdateCommentResponse", "SubmissionResponse", "SubmissionFeedbackResponse",
    "DocumentResponse", "DocumentCommentCreate", "DocumentCommentResponse",
    "MessageCreate", "MessageResponse", "ConversationResponse", "NotificationResponse", "MeetingCreate", "MeetingUpdate", "MeetingResponse", "ActionItemCreate", "ActionItemResponse", "MeetingNoteCreate", "MeetingNoteResponse",
    "AIChatRequest", "AIChatResponse", "AIChatSource", "AIInsightResponse", "AIAnalysisResponse", "AuditLogResponse", "GitHubIntegrationResponse", "GitHubActivityResponse"
]
