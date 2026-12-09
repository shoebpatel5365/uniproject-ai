from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.api.deps import get_current_user, verify_project_membership
from app.models.user import User
from app.models.project import Project, ProjectInvitation, ProjectEvent
from app.schemas.project import (
    ProjectResponse, ProjectMemberResponse, ProjectMemberAdd, ProjectInvitationCreate,
    ProjectInvitationResponse, ProjectHealthResponse, ProjectEventResponse,
    ProjectBroadcastRequest, ProjectBroadcastResponse
)
from app.schemas.user import UserResponse
from app.services.project_service import (
    get_user_projects, get_project_details, invite_student_to_project,
    respond_to_project_invitation, calculate_deterministic_health,
    list_project_invitations, cancel_project_invitation, send_supervisor_broadcast,
    add_project_member_direct, remove_project_member
)

router = APIRouter(prefix="/projects", tags=["Projects & Teams"])

@router.get("/students/search", response_model=List[UserResponse])
async def search_students(
    query: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Allow students and teachers to search enrolled students by name, email, or roll number."""
    from app.models.user import Role, StudentProfile
    stmt = (
        select(User)
        .join(Role)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .options(selectinload(User.role), selectinload(User.student_profile))
        .where(Role.name == "STUDENT", User.is_active == True)
    )
    if query and query.strip():
        q = f"%{query.strip()}%"
        stmt = stmt.where(
            User.full_name.ilike(q) |
            User.email.ilike(q) |
            StudentProfile.student_id_number.ilike(q)
        )
    stmt = stmt.order_by(User.full_name.asc()).limit(20)
    res = await db.execute(stmt)
    return list(res.scalars().all())

@router.get("", response_model=List[ProjectResponse])
async def list_projects(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await get_user_projects(db, current_user)

@router.get("/invitations/my", response_model=List[ProjectInvitationResponse])
async def list_my_invitations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(ProjectInvitation)
        .options(
            selectinload(ProjectInvitation.invited_by),
            selectinload(ProjectInvitation.student),
            selectinload(ProjectInvitation.project)
        )
        .where(ProjectInvitation.student_id == current_user.id, ProjectInvitation.status == "PENDING")
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

@router.post("/invitations/{invitation_id}/respond", response_model=ProjectInvitationResponse)
async def respond_invitation(
    invitation_id: str,
    accept: bool,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await respond_to_project_invitation(db, invitation_id, current_user, accept)

@router.get("/{id}", response_model=ProjectResponse)
async def get_project(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await get_project_details(db, id, current_user)

@router.get("/{id}/team", response_model=List[ProjectMemberResponse])
async def get_project_team(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return project.members

@router.post("/{id}/members", response_model=ProjectMemberResponse)
async def add_team_member(
    id: str,
    data: ProjectMemberAdd,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Directly add an enrolled student to the project team."""
    return await add_project_member_direct(db, id, data.identifier, current_user, data.role or "MEMBER")

@router.delete("/{id}/members/{member_id}", status_code=204)
async def delete_team_member(
    id: str,
    member_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Remove a student member from the project team."""
    await remove_project_member(db, id, member_id, current_user)


@router.post("/{id}/invitations", response_model=ProjectInvitationResponse)
async def invite_team_member(
    id: str,
    data: ProjectInvitationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from fastapi import HTTPException
    target = data.identifier or data.student_id
    if not target:
        raise HTTPException(status_code=400, detail="Student email, roll number, or ID is required")
    return await invite_student_to_project(db, id, target, current_user)

@router.get("/{id}/invitations", response_model=List[ProjectInvitationResponse])
async def get_project_invitations(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await list_project_invitations(db, id, current_user)

@router.delete("/{id}/invitations/{invitation_id}", status_code=204)
async def revoke_invitation(
    id: str,
    invitation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    await cancel_project_invitation(db, id, invitation_id, current_user)

@router.get("/{id}/health", response_model=ProjectHealthResponse)
async def get_project_health(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await calculate_deterministic_health(db, id)

@router.get("/{id}/events", response_model=List[ProjectEventResponse])
async def get_project_events(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(ProjectEvent)
        .options(selectinload(ProjectEvent.actor))
        .where(ProjectEvent.project_id == id)
        .order_by(ProjectEvent.created_at.desc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

@router.post("/{id}/broadcast", response_model=ProjectBroadcastResponse)
async def broadcast_supervisor_reminder(
    id: str,
    data: ProjectBroadcastRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Allow assigned faculty supervisor to send official notices or reminders to the group."""
    res = await send_supervisor_broadcast(
        db=db,
        project_id=id,
        title=data.title,
        message=data.message,
        broadcast_type=data.broadcast_type or "SUPERVISOR_REMINDER",
        sender=current_user
    )
    return res

