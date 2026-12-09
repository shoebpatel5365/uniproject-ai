from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user, verify_project_membership, require_role
from app.models.user import User
from app.models.project import Project
from app.models.update import WeeklyUpdate, WeeklyUpdateComment
from app.schemas.update import WeeklyUpdateCreate, WeeklyUpdateReviewRequest, WeeklyUpdateResponse, WeeklyUpdateCommentCreate, WeeklyUpdateCommentResponse
from app.services.update_service import list_weekly_reports, get_weekly_report, submit_weekly_report, review_weekly_report, add_weekly_update_comment

router = APIRouter(tags=["Weekly Reports"])

@router.get("/projects/{id}/weekly-reports", response_model=List[WeeklyUpdateResponse])
async def get_reports(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await list_weekly_reports(db, id)

@router.post("/projects/{id}/weekly-reports", response_model=WeeklyUpdateResponse)
async def submit_report(
    id: str,
    data: WeeklyUpdateCreate,
    project: Project = Depends(verify_project_membership),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await submit_weekly_report(db, id, data, current_user)

@router.get("/weekly-reports/{report_id}", response_model=WeeklyUpdateResponse)
async def get_single_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await get_weekly_report(db, report_id)

@router.post("/weekly-reports/{report_id}/review", response_model=WeeklyUpdateResponse)
async def review_report(
    report_id: str,
    review_req: WeeklyUpdateReviewRequest,
    current_user: User = Depends(require_role(["TEACHER", "ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    return await review_weekly_report(db, report_id, review_req, current_user)

@router.post("/weekly-reports/{report_id}/comments", response_model=WeeklyUpdateCommentResponse)
async def add_report_comment(
    report_id: str,
    data: WeeklyUpdateCommentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await add_weekly_update_comment(db, report_id, data.comment, current_user)
