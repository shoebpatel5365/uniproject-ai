from typing import Optional, List
from fastapi import APIRouter, Depends, Request, Body
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.schemas.auth import (
    LoginRequest, RegisterRequest, TokenResponse, RefreshTokenRequest,
    ChangePasswordRequest, CheckEmailRequest, CheckEmailResponse
)
from app.schemas.user import UserResponse
from app.api.deps import get_current_user
from app.models.user import User, Role, TeacherProfile
from app.services.auth_service import (
    register_user, authenticate_user, refresh_access_token,
    change_user_password, forgot_password, reset_password, check_email_exists
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


class UpdateProfileBody(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None


class ForgotPasswordBody(BaseModel):
    email: str


class ResetPasswordBody(BaseModel):
    token: str
    new_password: str


@router.post("/check-email", response_model=CheckEmailResponse)
async def check_email(req: CheckEmailRequest, db: AsyncSession = Depends(get_db)):
    """Internally verify whether an institutional email or student/faculty ID exists."""
    return await check_email_exists(db, req.email)


@router.post("/register", response_model=TokenResponse)
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)):
    return await register_user(db, req)


@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    client_ip = request.client.host if request.client else None
    return await authenticate_user(db, req, ip_address=client_ip)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(req: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    return await refresh_access_token(db, req.refresh_token)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserResponse)
async def update_profile(
    body: UpdateProfileBody,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update own profile information (name, phone, bio)."""
    if body.full_name is not None:
        current_user.full_name = body.full_name
    if body.phone is not None:
        current_user.phone = body.phone
    if body.bio is not None:
        current_user.bio = body.bio

    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.post("/change-password")
async def change_password(
    req: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    await change_user_password(db, current_user.id, req.old_password, req.new_password)
    return {"message": "Password changed successfully"}


@router.post("/forgot-password")
async def forgot_password_endpoint(body: ForgotPasswordBody, db: AsyncSession = Depends(get_db)):
    """Request a password reset token (shown on-screen — no email server configured)."""
    return await forgot_password(db, body.email)


@router.post("/reset-password")
async def reset_password_endpoint(body: ResetPasswordBody, db: AsyncSession = Depends(get_db)):
    """Reset password using a token obtained from the forgot-password endpoint."""
    return await reset_password(db, body.token, body.new_password)


@router.get("/teachers", response_model=List[UserResponse])
async def list_teachers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Public-to-authenticated endpoint: list all active teachers (for proposal/invitation pages)."""
    stmt = (
        select(User)
        .join(Role)
        .options(
            selectinload(User.role),
            selectinload(User.teacher_profile)
        )
        .where(Role.name == "TEACHER", User.is_active == True)
        .order_by(User.full_name)
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())
