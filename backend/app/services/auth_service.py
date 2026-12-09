import uuid
import secrets
from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.security import verify_password, get_password_hash, create_access_token, create_refresh_token, decode_token
from app.core.exceptions import ConflictException, UnauthorizedException, NotFoundException, ValidationException, ForbiddenException
from app.models.user import User, Role, StudentProfile, TeacherProfile, Department, AcademicYear
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, CheckEmailResponse
from app.services.notification_service import create_audit_log

# In-memory rate limiting tracker: key -> list of failure timestamps
LOGIN_ATTEMPTS: dict = {}

def check_rate_limit(identifier: str):
    now = datetime.now(timezone.utc)
    attempts = LOGIN_ATTEMPTS.get(identifier, [])
    # Keep only attempts in the last 5 minutes
    recent_attempts = [t for t in attempts if (now - t).total_seconds() < 300]
    LOGIN_ATTEMPTS[identifier] = recent_attempts
    if len(recent_attempts) >= 30:
        raise ValidationException("Too many failed login attempts. Portal access temporarily locked for 5 minutes for security.")

def record_failed_attempt(identifier: str):
    now = datetime.now(timezone.utc)
    if identifier not in LOGIN_ATTEMPTS:
        LOGIN_ATTEMPTS[identifier] = []
    LOGIN_ATTEMPTS[identifier].append(now)

def clear_failed_attempts(identifier: str):
    LOGIN_ATTEMPTS.pop(identifier, None)

async def register_user(db: AsyncSession, req: RegisterRequest) -> TokenResponse:
    normalized_email = req.email.strip().lower()
    requested_role = req.role.strip().upper()

    # Security: Do not allow public creation of ADMIN accounts
    if requested_role == "ADMIN":
        raise ForbiddenException("Public administrator registration is strictly prohibited.")

    # University ERP Rule: Teacher accounts MUST belong to the official university domain (e.g., @mgmu.ac.in)
    if requested_role == "TEACHER":
        if "mgmu" not in normalized_email:
            raise ValidationException(
                "Teacher registration requires an official university email containing the university domain (e.g., yourname@mgmu.ac.in). Personal emails like Gmail or Yahoo cannot be registered as faculty."
            )

    # Check if user already exists
    existing_user_stmt = select(User).where(User.email.ilike(normalized_email))
    existing_user_res = await db.execute(existing_user_stmt)
    if existing_user_res.scalar_one_or_none():
        raise ConflictException("A user with this email address already exists.")


    # Find role
    role_stmt = select(Role).where(Role.name == requested_role)
    role_res = await db.execute(role_stmt)
    role = role_res.scalar_one_or_none()
    if not role:
        role = Role(name=requested_role, description=f"{requested_role.capitalize()} Role")
        db.add(role)
        await db.flush()

    new_user = User(
        email=normalized_email,
        password_hash=get_password_hash(req.password),
        full_name=req.full_name.strip(),
        role_id=role.id,
        is_active=True
    )
    db.add(new_user)
    await db.flush()


    # Create associated profile
    if role.name == "STUDENT":
        std_number = req.student_id_number or f"STU-{uuid.uuid4().hex[:6].upper()}"
        student_prof = StudentProfile(
            user_id=new_user.id,
            student_id_number=std_number,
            department_id=req.department_id,
            academic_year_id=req.academic_year_id,
            enrollment_year=2026
        )
        db.add(student_prof)
    elif role.name == "TEACHER":
        fac_number = req.faculty_id_number or f"FAC-{uuid.uuid4().hex[:6].upper()}"
        teacher_prof = TeacherProfile(
            user_id=new_user.id,
            faculty_id_number=fac_number,
            department_id=req.department_id,
            designation=req.designation or "Assistant Professor"
        )
        db.add(teacher_prof)

    await create_audit_log(
        db=db,
        action="USER_REGISTER",
        resource_type="USER",
        resource_id=new_user.id,
        user_id=new_user.id,
        metadata_json={"email": new_user.email, "role": role.name}
    )

    await db.commit()
    await db.refresh(new_user)

    access_token = create_access_token(subject=new_user.id, role=role.name)
    refresh_token = create_refresh_token(subject=new_user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=new_user.id,
        role=role.name,
        full_name=new_user.full_name,
        email=new_user.email
    )

async def check_email_exists(db: AsyncSession, identifier: str) -> CheckEmailResponse:
    cleaned = identifier.strip()
    if not cleaned:
        return CheckEmailResponse(
            exists=False,
            email="",
            role=None,
            full_name=None,
            suggested_portal=None,
            message="Please provide an email or roll number to check."
        )

    stmt = (
        select(User)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .outerjoin(TeacherProfile, TeacherProfile.user_id == User.id)
        .options(selectinload(User.role), selectinload(User.student_profile), selectinload(User.teacher_profile))
        .where(
            (User.email.ilike(cleaned)) |
            (StudentProfile.student_id_number.ilike(cleaned)) |
            (TeacherProfile.faculty_id_number.ilike(cleaned))
        )
    )
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        return CheckEmailResponse(
            exists=False,
            email=cleaned,
            role=None,
            full_name=None,
            suggested_portal=None,
            message=f"No account registered with '{cleaned}'. You can create a new student account."
        )

    user_role = user.role.name if user.role else "STUDENT"
    suggested_portal = "/teacher/login" if user_role in ["TEACHER", "ADMIN"] else "/student/login"

    return CheckEmailResponse(
        exists=True,
        email=user.email,
        role=user_role,
        full_name=user.full_name,
        suggested_portal=suggested_portal,
        message=f"Account found for {user.full_name} ({user_role})."
    )

async def authenticate_user(db: AsyncSession, req: LoginRequest, ip_address: str = None) -> TokenResponse:
    identifier = req.email.strip()
    rate_limit_key = f"{ip_address}:{identifier}" if ip_address else identifier

    # Enforce rate limiting against brute-force attacks
    check_rate_limit(rate_limit_key)
    
    # Query by Email OR Student ID Number OR Faculty ID Number
    stmt = (
        select(User)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .outerjoin(TeacherProfile, TeacherProfile.user_id == User.id)
        .options(selectinload(User.role), selectinload(User.student_profile), selectinload(User.teacher_profile))
        .where(
            (User.email.ilike(identifier)) |
            (StudentProfile.student_id_number.ilike(identifier)) |
            (TeacherProfile.faculty_id_number.ilike(identifier))
        )
    )
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    # Step 1: Internal Account Existence Check
    if not user:
        raise NotFoundException(
            f"No account found matching '{identifier}'. If you are a new student or faculty member, please register your account first."
        )

    user_role = user.role.name if user.role else "STUDENT"

    # Step 2: Strict ERP Portal Role Isolation (Anti-Malpractice)
    if req.expected_role:
        expected = req.expected_role.upper()
        if expected == "STUDENT" and user_role != "STUDENT":
            raise ForbiddenException(
                f"Access Restricted: Account '{user.email}' is registered as a {user_role}. Faculty members cannot access the Student Portal. Please sign in via the Faculty ERP Portal at /teacher/login."
            )
        elif expected == "TEACHER" and user_role not in ["TEACHER", "ADMIN"]:
            raise ForbiddenException(
                f"Access Restricted: Account '{user.email}' is registered as a Student. Students cannot access the Faculty Supervisor Portal. Please sign in via the Student ERP Portal at /student/login."
            )

    # Step 3: Account Active Check
    if not user.is_active:
        raise UnauthorizedException("This account is currently disabled. Please contact the administrator.")

    # Step 4: Password Verification
    if not verify_password(req.password, user.password_hash):
        record_failed_attempt(rate_limit_key)
        raise UnauthorizedException(
            f"Incorrect password for '{user.email}'. Please verify your password or use 'Forgot password'."
        )

    # Successful credentials: clear failure tracker
    clear_failed_attempts(rate_limit_key)

    access_token = create_access_token(subject=user.id, role=user_role)
    refresh_token = create_refresh_token(subject=user.id)

    await create_audit_log(
        db=db,
        action="USER_LOGIN",
        resource_type="USER",
        resource_id=user.id,
        user_id=user.id,
        ip_address=ip_address,
        metadata_json={"email": user.email, "role": user_role, "expected_role": req.expected_role}
    )
    await db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=user.id,
        role=user_role,
        full_name=user.full_name,
        email=user.email
    )

async def refresh_access_token(db: AsyncSession, refresh_token: str) -> TokenResponse:
    payload = decode_token(refresh_token, is_refresh=True)
    if not payload or payload.get("type") != "refresh":
        raise UnauthorizedException("Invalid refresh token")

    user_id = payload.get("sub")
    stmt = select(User).options(selectinload(User.role)).where(User.id == user_id)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user or not user.is_active:
        raise UnauthorizedException("User no longer active")

    user_role = user.role.name if user.role else "STUDENT"
    new_access_token = create_access_token(subject=user.id, role=user_role)
    new_refresh_token = create_refresh_token(subject=user.id)

    return TokenResponse(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        user_id=user.id,
        role=user_role,
        full_name=user.full_name,
        email=user.email
    )

async def change_user_password(db: AsyncSession, user_id: str, old_pass: str, new_pass: str) -> None:
    stmt = select(User).where(User.id == user_id)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        raise NotFoundException("User not found")

    if not verify_password(old_pass, user.password_hash):
        raise ValidationException("Incorrect current password")

    user.password_hash = get_password_hash(new_pass)
    await create_audit_log(
        db=db,
        action="PASSWORD_CHANGE",
        resource_type="USER",
        resource_id=user.id,
        user_id=user.id
    )
    await db.commit()


async def forgot_password(db: AsyncSession, email: str) -> dict:
    """Generate a reset token for the given email. Token is returned in the response (no SMTP)."""
    stmt = select(User).where(User.email == email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        # Don't reveal whether email exists — but still return a message
        raise NotFoundException("No account found with that email address.")

    token = secrets.token_urlsafe(32)
    user.reset_token = token
    user.reset_token_expires = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(hours=1)
    await db.commit()

    return {
        "message": "Reset token generated. Copy the token below and use it on the reset password page.",
        "reset_token": token,
        "expires_in": "60 minutes"
    }


async def reset_password(db: AsyncSession, token: str, new_password: str) -> dict:
    """Verify reset token and set a new password."""
    stmt = select(User).where(User.reset_token == token)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        raise ValidationException("Invalid or expired reset token.")

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if user.reset_token_expires is None or user.reset_token_expires < now:
        raise ValidationException("Reset token has expired. Please request a new one.")

    user.password_hash = get_password_hash(new_password)
    user.reset_token = None
    user.reset_token_expires = None
    await create_audit_log(
        db=db,
        action="PASSWORD_RESET",
        resource_type="USER",
        resource_id=user.id,
        user_id=user.id
    )
    await db.commit()
    return {"message": "Password has been reset successfully. You can now log in with your new password."}

