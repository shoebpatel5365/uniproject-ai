import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class ProjectProposal(Base):
    __tablename__ = "project_proposals"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    student_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    abstract = Column(Text, nullable=False)
    problem_statement = Column(Text, nullable=False)
    proposed_solution = Column(Text, nullable=False)
    objectives = Column(JSON, nullable=False, default=list)
    technologies = Column(JSON, nullable=False, default=list)
    expected_outcome = Column(Text, nullable=False)
    innovation = Column(Text, nullable=True)
    estimated_duration = Column(String(50), default="6 Months")
    required_resources = Column(Text, nullable=True)
    category = Column(String(100), default="Computer Science")
    department_id = Column(String(36), ForeignKey("departments.id"), nullable=True)
    preferred_teacher_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    alternative_teacher_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    status = Column(String(30), default="DRAFT", index=True) # DRAFT, SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, REVISION_REQUESTED, WITHDRAWN
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None), onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    student = relationship("User", foreign_keys=[student_id], back_populates="submitted_proposals", lazy="selectin")
    preferred_teacher = relationship("User", foreign_keys=[preferred_teacher_id], lazy="selectin")
    alternative_teacher = relationship("User", foreign_keys=[alternative_teacher_id], lazy="selectin")
    department = relationship("Department", back_populates="proposals", lazy="selectin")
    reviews = relationship("ProposalReview", back_populates="proposal", cascade="all, delete-orphan", lazy="selectin", order_by="desc(ProposalReview.created_at)")
    history = relationship("ProposalHistory", back_populates="proposal", cascade="all, delete-orphan", lazy="selectin", order_by="desc(ProposalHistory.created_at)")
    project = relationship("Project", back_populates="proposal", uselist=False)

class ProposalReview(Base):
    __tablename__ = "proposal_reviews"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    proposal_id = Column(String(36), ForeignKey("project_proposals.id", ondelete="CASCADE"), nullable=False, index=True)
    reviewer_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    decision = Column(String(30), nullable=False) # APPROVED, REJECTED, REVISION_REQUESTED
    comments = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    proposal = relationship("ProjectProposal", back_populates="reviews")
    reviewer = relationship("User", lazy="selectin")

class ProposalHistory(Base):
    __tablename__ = "proposal_history"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    proposal_id = Column(String(36), ForeignKey("project_proposals.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    action = Column(String(50), nullable=False)
    previous_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    proposal = relationship("ProjectProposal", back_populates="history")
    actor = relationship("User", lazy="selectin")
