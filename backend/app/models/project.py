import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Float, JSON, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Project(Base):
    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    proposal_id = Column(String(36), ForeignKey("project_proposals.id"), unique=True, nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    department_id = Column(String(36), ForeignKey("departments.id"), nullable=True)
    academic_year_id = Column(String(36), ForeignKey("academic_years.id"), nullable=True)
    teacher_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    status = Column(String(30), default="ACTIVE", index=True) # PLANNING, ACTIVE, SUBMITTED, COMPLETED, ARCHIVED
    health_score = Column(Float, default=100.0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None), onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    proposal = relationship("ProjectProposal", back_populates="project")
    department = relationship("Department", back_populates="projects", lazy="selectin")
    academic_year = relationship("AcademicYear", back_populates="projects", lazy="selectin")
    teacher = relationship("User", foreign_keys=[teacher_id], back_populates="supervised_projects", lazy="selectin")
    
    group = relationship("ProjectGroup", back_populates="project", uselist=False, cascade="all, delete-orphan", lazy="selectin")
    members = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    invitations = relationship("ProjectInvitation", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    milestones = relationship("Milestone", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    weekly_updates = relationship("WeeklyUpdate", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    documents = relationship("Document", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    meetings = relationship("Meeting", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    events = relationship("ProjectEvent", back_populates="project", cascade="all, delete-orphan", lazy="selectin", order_by="desc(ProjectEvent.created_at)")
    risks = relationship("ProjectRisk", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    conversations = relationship("Conversation", back_populates="project", cascade="all, delete-orphan", lazy="selectin")
    github_integration = relationship("GitHubIntegration", back_populates="project", uselist=False, cascade="all, delete-orphan", lazy="selectin")

class ProjectGroup(Base):
    __tablename__ = "project_groups"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), unique=True, nullable=False)
    name = Column(String(150), nullable=False)
    leader_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    project = relationship("Project", back_populates="group")
    leader = relationship("User", foreign_keys=[leader_id], lazy="selectin")

class ProjectMember(Base):
    __tablename__ = "project_members"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(30), nullable=False) # LEADER, MEMBER, SUPERVISOR
    joined_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    __table_args__ = (UniqueConstraint("project_id", "user_id", name="uq_project_user_member"),)

    project = relationship("Project", back_populates="members")
    user = relationship("User", back_populates="project_memberships", lazy="selectin")

class ProjectInvitation(Base):
    __tablename__ = "project_invitations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    invited_by_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    student_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    status = Column(String(30), default="PENDING") # PENDING, ACCEPTED, REJECTED, EXPIRED
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    project = relationship("Project", back_populates="invitations", lazy="selectin")
    invited_by = relationship("User", foreign_keys=[invited_by_id], lazy="selectin")
    student = relationship("User", foreign_keys=[student_id], lazy="selectin")

class ProjectEvent(Base):
    __tablename__ = "project_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    event_type = Column(String(50), nullable=False)
    description = Column(Text, nullable=False)
    metadata_json = Column(JSON, nullable=True, default=dict)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    project = relationship("Project", back_populates="events")
    actor = relationship("User", lazy="selectin")

class ProjectRisk(Base):
    __tablename__ = "project_risks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    severity = Column(String(20), nullable=False) # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String(20), default="OPEN") # OPEN, RESOLVED, MITIGATED
    mitigation_plan = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    project = relationship("Project", back_populates="risks")
