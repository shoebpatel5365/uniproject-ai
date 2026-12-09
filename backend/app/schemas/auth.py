from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
    full_name: str
    email: str

class LoginRequest(BaseModel):
    email: str  # Accepts Email or Student/Faculty ID Number
    password: str
    expected_role: Optional[str] = None  # STUDENT or TEACHER for portal isolation

class CheckEmailRequest(BaseModel):
    email: str

class CheckEmailResponse(BaseModel):
    exists: bool
    email: str
    role: Optional[str] = None
    full_name: Optional[str] = None
    suggested_portal: Optional[str] = None
    message: str

class RegisterRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2)
    role: str # STUDENT, TEACHER, ADMIN
    department_id: Optional[str] = None
    # For students
    student_id_number: Optional[str] = None
    academic_year_id: Optional[str] = None
    # For teachers
    faculty_id_number: Optional[str] = None
    designation: Optional[str] = None

    @field_validator('email')
    @classmethod
    def validate_and_clean_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not cleaned or '@' not in cleaned or '.' not in cleaned.split('@')[-1]:
            raise ValueError('Please enter a valid email address (e.g., student@gmail.com).')
        return cleaned

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str = Field(..., min_length=6)
