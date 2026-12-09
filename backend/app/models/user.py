import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Role(Base):
    __tablename__ = "roles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(30), unique=True, nullable=False, index=True) # ADMIN, TEACHER, STUDENT
    description = Column(Text, nullable=True)

    users = relationship("User", back_populates="role")

class Department(Base):
    __tablename__ = "departments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), unique=True, nullable=False)
    code = Column(String(20), unique=True, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    students = relationship("StudentProfile", back_populates="department")
    teachers = relationship("TeacherProfile", back_populates="department")
    proposals = relationship("ProjectProposal", back_populates="department")
    projects = relationship("Project", back_populates="department")

class AcademicYear(Base):
    __tablename__ = "academic_years"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    year_name = Column(String(20), unique=True, nullable=False) # e.g. "2025-2026"
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    students = relationship("StudentProfile", back_populates="academic_year")
    projects = relationship("Project", back_populates="academic_year")

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role_id = Column(String(36), ForeignKey("roles.id"), nullable=False)
    is_active = Column(Boolean, default=True)
    avatar_url = Column(String(500), nullable=True)
    phone = Column(String(30), nullable=True)
    bio = Column(Text, nullable=True)
    reset_token = Column(String(100), nullable=True)
    reset_token_expires = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None), onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None))


    role = relationship("Role", back_populates="users", lazy="selectin")
    student_profile = relationship("StudentProfile", back_populates="user", uselist=False, lazy="selectin", cascade="all, delete-orphan")
    teacher_profile = relationship("TeacherProfile", back_populates="user", uselist=False, lazy="selectin", cascade="all, delete-orphan")
    
    submitted_proposals = relationship("ProjectProposal", back_populates="student", foreign_keys="ProjectProposal.student_id")
    supervised_projects = relationship("Project", back_populates="teacher", foreign_keys="Project.teacher_id")
    project_memberships = relationship("ProjectMember", back_populates="user")
    assigned_tasks = relationship("Task", back_populates="assigned_user", foreign_keys="Task.assigned_user_id")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")

class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    student_id_number = Column(String(50), unique=True, nullable=False)
    department_id = Column(String(36), ForeignKey("departments.id"), nullable=True)
    academic_year_id = Column(String(36), ForeignKey("academic_years.id"), nullable=True)
    enrollment_year = Column(Integer, nullable=True)

    user = relationship("User", back_populates="student_profile")
    department = relationship("Department", back_populates="students", lazy="selectin")
    academic_year = relationship("AcademicYear", back_populates="students", lazy="selectin")

class TeacherProfile(Base):
    __tablename__ = "teacher_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    faculty_id_number = Column(String(50), unique=True, nullable=False)
    department_id = Column(String(36), ForeignKey("departments.id"), nullable=True)
    designation = Column(String(100), default="Assistant Professor")
    max_supervision_capacity = Column(Integer, default=10)

    user = relationship("User", back_populates="teacher_profile")
    department = relationship("Department", back_populates="teachers", lazy="selectin")
