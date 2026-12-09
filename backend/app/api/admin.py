from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.api.deps import require_role
from app.models.user import User, Role, Department, AcademicYear, StudentProfile, TeacherProfile
from app.models.project import Project
from app.models.ai import AuditLog
from app.schemas.user import UserResponse, DepartmentResponse, AcademicYearResponse
from app.schemas.ai import AuditLogResponse
from app.services.notification_service import create_audit_log

router = APIRouter(prefix="/admin", tags=["Admin Management"])


# ─────────────────────────────────────────
# Request bodies
# ─────────────────────────────────────────

class CreateUserBody(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str  # STUDENT | TEACHER | ADMIN
    department_id: Optional[str] = None

class UpdateUserRoleBody(BaseModel):
    role: str  # STUDENT | TEACHER | ADMIN

class UpdateUserStatusBody(BaseModel):
    is_active: bool


# ─────────────────────────────────────────
# Stats
# ─────────────────────────────────────────

@router.get("/stats")
async def get_system_stats(
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    student_role_stmt = select(Role.id).where(Role.name == "STUDENT")
    s_role_res = await db.execute(student_role_stmt)
    student_role_id = s_role_res.scalar_one_or_none()

    teacher_role_stmt = select(Role.id).where(Role.name == "TEACHER")
    t_role_res = await db.execute(teacher_role_stmt)
    teacher_role_id = t_role_res.scalar_one_or_none()

    students_count = 0
    if student_role_id:
        std_stmt = select(func.count(User.id)).where(User.role_id == student_role_id)
        students_count = (await db.execute(std_stmt)).scalar_one() or 0

    teachers_count = 0
    if teacher_role_id:
        teach_stmt = select(func.count(User.id)).where(User.role_id == teacher_role_id)
        teachers_count = (await db.execute(teach_stmt)).scalar_one() or 0

    total_projects_stmt = select(func.count(Project.id))
    total_projects = (await db.execute(total_projects_stmt)).scalar_one() or 0

    active_projects_stmt = select(func.count(Project.id)).where(Project.status == "ACTIVE")
    active_projects = (await db.execute(active_projects_stmt)).scalar_one() or 0

    completed_projects_stmt = select(func.count(Project.id)).where(Project.status == "COMPLETED")
    completed_projects = (await db.execute(completed_projects_stmt)).scalar_one() or 0

    dept_stmt = select(func.count(Department.id))
    departments_count = (await db.execute(dept_stmt)).scalar_one() or 0

    return {
        "total_students": students_count,
        "total_teachers": teachers_count,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "departments_count": departments_count
    }


# ─────────────────────────────────────────
# User Management
# ─────────────────────────────────────────

@router.get("/users", response_model=List[UserResponse])
async def list_users(
    role: Optional[str] = None,
    search: Optional[str] = None,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(User)
        .options(
            selectinload(User.role),
            selectinload(User.student_profile),
            selectinload(User.teacher_profile)
        )
        .order_by(User.created_at.desc())
    )
    if role:
        stmt = stmt.join(Role).where(Role.name == role.upper())
    if search:
        stmt = stmt.where(User.full_name.ilike(f"%{search}%") | User.email.ilike(f"%{search}%"))

    res = await db.execute(stmt)
    return list(res.scalars().all())


@router.post("/users", response_model=UserResponse, status_code=201)
async def create_user(
    body: CreateUserBody,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    """Admin creates a new user account directly."""
    # Check email uniqueness
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="A user with this email already exists.")

    # Get role
    role_res = await db.execute(select(Role).where(Role.name == body.role.upper()))
    role_obj = role_res.scalar_one_or_none()
    if not role_obj:
        raise HTTPException(status_code=400, detail=f"Invalid role: {body.role}")

    from app.core.security import get_password_hash
    hashed = get_password_hash(body.password)
    new_user = User(
        full_name=body.full_name,
        email=body.email,
        password_hash=hashed,
        role_id=role_obj.id,
        is_active=True
    )
    db.add(new_user)
    await db.flush()

    # Create role-specific profile
    if body.role.upper() == "STUDENT":
        profile = StudentProfile(user_id=new_user.id, department_id=body.department_id)
        db.add(profile)
    elif body.role.upper() == "TEACHER":
        profile = TeacherProfile(user_id=new_user.id, department_id=body.department_id)
        db.add(profile)

    await create_audit_log(
        db=db,
        action="ADMIN_CREATE_USER",
        resource_type="USER",
        resource_id=new_user.id,
        user_id=admin.id,
        metadata_json={"email": body.email, "role": body.role}
    )

    await db.commit()
    await db.refresh(new_user)

    # Reload with relationships
    stmt = (
        select(User)
        .options(selectinload(User.role), selectinload(User.student_profile), selectinload(User.teacher_profile))
        .where(User.id == new_user.id)
    )
    res = await db.execute(stmt)
    return res.scalar_one()


@router.patch("/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id: str,
    body: UpdateUserRoleBody,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    """Change a user's role."""
    user_res = await db.execute(
        select(User).options(selectinload(User.role)).where(User.id == user_id)
    )
    target = user_res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    role_res = await db.execute(select(Role).where(Role.name == body.role.upper()))
    new_role = role_res.scalar_one_or_none()
    if not new_role:
        raise HTTPException(status_code=400, detail=f"Invalid role: {body.role}")

    old_role = target.role.name if target.role else "UNKNOWN"
    target.role_id = new_role.id

    await create_audit_log(
        db=db,
        action="ADMIN_UPDATE_ROLE",
        resource_type="USER",
        resource_id=user_id,
        user_id=admin.id,
        metadata_json={"old_role": old_role, "new_role": body.role}
    )

    await db.commit()
    stmt = (
        select(User)
        .options(selectinload(User.role), selectinload(User.student_profile), selectinload(User.teacher_profile))
        .where(User.id == user_id)
    )
    res = await db.execute(stmt)
    return res.scalar_one()


@router.patch("/users/{user_id}/status", response_model=UserResponse)
async def update_user_status(
    user_id: str,
    body: UpdateUserStatusBody,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    """Activate or deactivate a user account."""
    user_res = await db.execute(select(User).where(User.id == user_id))
    target = user_res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="Admins cannot deactivate their own account.")

    target.is_active = body.is_active
    action = "ADMIN_ACTIVATE_USER" if body.is_active else "ADMIN_DEACTIVATE_USER"

    await create_audit_log(
        db=db,
        action=action,
        resource_type="USER",
        resource_id=user_id,
        user_id=admin.id,
        metadata_json={"is_active": body.is_active}
    )

    await db.commit()
    stmt = (
        select(User)
        .options(selectinload(User.role), selectinload(User.student_profile), selectinload(User.teacher_profile))
        .where(User.id == user_id)
    )
    res = await db.execute(stmt)
    return res.scalar_one()


@router.delete("/users/{user_id}", status_code=204)
async def delete_user(
    user_id: str,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    """Permanently delete a user account (use with caution)."""
    user_res = await db.execute(select(User).where(User.id == user_id))
    target = user_res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="Admins cannot delete their own account.")

    await create_audit_log(
        db=db,
        action="ADMIN_DELETE_USER",
        resource_type="USER",
        resource_id=user_id,
        user_id=admin.id,
        metadata_json={"email": target.email}
    )
    await db.delete(target)
    await db.commit()


# ─────────────────────────────────────────
# Departments & Academic Years
# ─────────────────────────────────────────

@router.get("/departments", response_model=List[DepartmentResponse])
async def get_departments(db: AsyncSession = Depends(get_db)):
    stmt = select(Department).order_by(Department.name.asc())
    res = await db.execute(stmt)
    return list(res.scalars().all())


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
async def create_department(
    name: str,
    code: str,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    dept = Department(name=name, code=code.upper())
    db.add(dept)
    await db.commit()
    await db.refresh(dept)
    return dept


@router.get("/academic-years", response_model=List[AcademicYearResponse])
async def get_academic_years(db: AsyncSession = Depends(get_db)):
    stmt = select(AcademicYear).order_by(AcademicYear.year_name.desc())
    res = await db.execute(stmt)
    return list(res.scalars().all())


# ─────────────────────────────────────────
# Audit Logs
# ─────────────────────────────────────────

@router.get("/audit-logs", response_model=List[AuditLogResponse])
async def get_audit_logs(
    limit: int = 50,
    resource_type: Optional[str] = None,
    admin: User = Depends(require_role(["ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(AuditLog)
        .options(selectinload(AuditLog.user))
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    if resource_type:
        stmt = stmt.where(AuditLog.resource_type == resource_type.upper())

    res = await db.execute(stmt)
    return list(res.scalars().all())
