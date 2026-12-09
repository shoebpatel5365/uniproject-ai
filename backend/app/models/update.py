import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Integer
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class WeeklyUpdate(Base):
    __tablename__ = "weekly_updates"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    submitted_by_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    week_number = Column(Integer, nullable=False)
    completed_work = Column(Text, nullable=False)
    current_work = Column(Text, nullable=False)
    problems = Column(Text, nullable=True)
    blockers = Column(Text, nullable=True)
    next_week_plan = Column(Text, nullable=False)
    evidence = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(30), default="SUBMITTED", index=True) # DRAFT, SUBMITTED, UNDER_REVIEW, APPROVED, CHANGES_REQUESTED
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None), onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    project = relationship("Project", back_populates="weekly_updates")
    submitted_by = relationship("User", lazy="joined")
    comments = relationship("WeeklyUpdateComment", back_populates="weekly_update", cascade="all, delete-orphan", order_by="asc(WeeklyUpdateComment.created_at)", lazy="selectin")

class WeeklyUpdateComment(Base):
    __tablename__ = "weekly_update_comments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    weekly_update_id = Column(String(36), ForeignKey("weekly_updates.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    weekly_update = relationship("WeeklyUpdate", back_populates="comments")
    user = relationship("User", lazy="joined")

class Submission(Base):
    __tablename__ = "submissions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    submitted_by_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    file_path = Column(String(500), nullable=True)
    status = Column(String(30), default="PENDING")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    project = relationship("Project")
    submitted_by = relationship("User", lazy="joined")
    feedback = relationship("SubmissionFeedback", back_populates="submission", cascade="all, delete-orphan")

class SubmissionFeedback(Base):
    __tablename__ = "submission_feedback"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    submission_id = Column(String(36), ForeignKey("submissions.id", ondelete="CASCADE"), nullable=False, index=True)
    teacher_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    feedback_text = Column(Text, nullable=False)
    grade = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    submission = relationship("Submission", back_populates="feedback")
    teacher = relationship("User", lazy="joined")
