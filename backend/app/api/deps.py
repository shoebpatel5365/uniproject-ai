from typing import List, Optional
from fastapi import Depends, Header, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import decode_token
from app.core.exceptions import UnauthorizedException, ForbiddenException, NotFoundException
from app.models.user import User, Role
from app.models.project import Project, ProjectMember

async def get_current_user(
    authorization: Optional[str] = Header(None),
    token: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db)
) -> User:
    jwt_token = None
    if authorization and authorization.startswith("Bearer "):
        jwt_token = authorization.split(" ")[1]
    elif token:
        jwt_token = token

    if not jwt_token:
        raise UnauthorizedException("Authentication token missing")

    payload = decode_token(jwt_token)
    if not payload or payload.get("type") != "access":
        raise UnauthorizedException("Invalid or expired token")

    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedException("Token payload missing subject")

    stmt = (
        select(User)
        .options(
            selectinload(User.role),
            selectinload(User.student_profile),
            selectinload(User.teacher_profile)
        )
        .where(User.id == user_id)
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise UnauthorizedException("User does not exist")
    if not user.is_active:
        raise ForbiddenException("User account is inactive")

    return user

def require_role(allowed_roles: List[str]):
    async def role_checker(current_user: User = Depends(get_current_user)) -> User:
        user_role = current_user.role.name if current_user.role else ""
        if user_role not in allowed_roles:
            raise ForbiddenException(f"Access denied. Requires one of roles: {', '.join(allowed_roles)}")
        return current_user
    return role_checker

async def verify_project_membership(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Project:
    stmt = (
        select(Project)
        .options(
            selectinload(Project.members),
            selectinload(Project.teacher)
        )
        .where(Project.id == id)
    )
    result = await db.execute(stmt)
    project = result.scalar_one_or_none()
    if not project:
        raise NotFoundException("Project not found")

    user_role = current_user.role.name if current_user.role else ""
    if user_role == "ADMIN":
        return project

    if user_role == "TEACHER" and project.teacher_id == current_user.id:
        return project

    # Check if user is a member
    is_member = any(m.user_id == current_user.id for m in project.members)
    if is_member:
        return project

    raise ForbiddenException("You do not have permission to access this project.")
