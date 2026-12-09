from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr, ConfigDict

class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str

class AcademicYearResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    year_name: str
    is_active: bool

class RoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str

class StudentProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id_number: str
    department: Optional[DepartmentResponse] = None
    academic_year: Optional[AcademicYearResponse] = None

class TeacherProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    faculty_id_number: str
    designation: Optional[str] = None
    department: Optional[DepartmentResponse] = None

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: EmailStr
    full_name: str
    is_active: bool
    avatar_url: Optional[str] = None
    role: Optional[RoleResponse] = None
    student_profile: Optional[StudentProfileResponse] = None
    teacher_profile: Optional[TeacherProfileResponse] = None
    created_at: datetime
