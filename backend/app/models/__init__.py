from app.core.database import Base
from app.models.user import Role, Department, AcademicYear, User, StudentProfile, TeacherProfile
from app.models.proposal import ProjectProposal, ProposalReview, ProposalHistory
from app.models.project import Project, ProjectGroup, ProjectMember, ProjectInvitation, ProjectEvent, ProjectRisk
from app.models.task import Milestone, Task, TaskComment, TaskHistory
from app.models.update import WeeklyUpdate, WeeklyUpdateComment, Submission, SubmissionFeedback
from app.models.document import Document, DocumentVersion, DocumentComment, DocumentChunk, DocumentEmbedding
from app.models.communication import Conversation, ConversationMember, Message, MessageAttachment, Notification, Meeting, MeetingParticipant, MeetingNote, ActionItem
from app.models.ai import AIInsight, AIAnalysis, AIChatSession, AIChatMessage, AuditLog, GitHubIntegration, GitHubActivity

__all__ = [
    "Base",
    "Role", "Department", "AcademicYear", "User", "StudentProfile", "TeacherProfile",
    "ProjectProposal", "ProposalReview", "ProposalHistory",
    "Project", "ProjectGroup", "ProjectMember", "ProjectInvitation", "ProjectEvent", "ProjectRisk",
    "Milestone", "Task", "TaskComment", "TaskHistory",
    "WeeklyUpdate", "WeeklyUpdateComment", "Submission", "SubmissionFeedback",
    "Document", "DocumentVersion", "DocumentComment", "DocumentChunk", "DocumentEmbedding",
    "Conversation", "ConversationMember", "Message", "MessageAttachment", "Notification",
    "Meeting", "MeetingParticipant", "MeetingNote", "ActionItem",
    "AIInsight", "AIAnalysis", "AIChatSession", "AIChatMessage", "AuditLog",
    "GitHubIntegration", "GitHubActivity"
]
