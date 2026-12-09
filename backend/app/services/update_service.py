from typing import List, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundException, ForbiddenException, ConflictException, ValidationException
from app.models.user import User
from app.models.project import Project, ProjectMember, ProjectEvent
from app.models.update import WeeklyUpdate, WeeklyUpdateComment
from app.schemas.update import WeeklyUpdateCreate, WeeklyUpdateReviewRequest, WeeklyUpdateCommentCreate
from app.services.notification_service import create_notification, create_audit_log

async def list_weekly_reports(db: AsyncSession, project_id: str) -> List[WeeklyUpdate]:
    stmt = (
        select(WeeklyUpdate)
        .options(
            selectinload(WeeklyUpdate.submitted_by),
            selectinload(WeeklyUpdate.comments).selectinload(WeeklyUpdateComment.user)
        )
        .where(WeeklyUpdate.project_id == project_id)
        .order_by(WeeklyUpdate.week_number.desc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

async def get_weekly_report(db: AsyncSession, report_id: str) -> WeeklyUpdate:
    stmt = (
        select(WeeklyUpdate)
        .options(
            selectinload(WeeklyUpdate.submitted_by),
            selectinload(WeeklyUpdate.comments).selectinload(WeeklyUpdateComment.user)
        )
        .where(WeeklyUpdate.id == report_id)
    )
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()
    if not report:
        raise NotFoundException("Weekly report not found")
    return report

async def submit_weekly_report(
    db: AsyncSession,
    project_id: str,
    data: WeeklyUpdateCreate,
    user: User
) -> WeeklyUpdate:
    p_stmt = select(Project).where(Project.id == project_id)
    p_res = await db.execute(p_stmt)
    project = p_res.scalar_one_or_none()
    if not project:
        raise NotFoundException("Project not found")

    # Check for existing report for this week number
    check_stmt = select(WeeklyUpdate).where(
        WeeklyUpdate.project_id == project_id,
        WeeklyUpdate.week_number == data.week_number
    )
    check_res = await db.execute(check_stmt)
    if check_res.scalar_one_or_none():
        raise ConflictException(f"A weekly report for week {data.week_number} already exists")

    report = WeeklyUpdate(
        project_id=project_id,
        submitted_by_id=user.id,
        week_number=data.week_number,
        completed_work=data.completed_work,
        current_work=data.current_work,
        problems=data.problems,
        blockers=data.blockers,
        next_week_plan=data.next_week_plan,
        evidence=data.evidence,
        notes=data.notes,
        status="SUBMITTED"
    )
    db.add(report)
    await db.flush()

    event = ProjectEvent(
        project_id=project_id,
        actor_id=user.id,
        event_type="WEEKLY_REPORT_SUBMITTED",
        description=f"Weekly Report for Week {data.week_number} submitted by {user.full_name}."
    )
    db.add(event)

    # Notify supervising teacher
    if project.teacher_id:
        await create_notification(
            db=db,
            user_id=project.teacher_id,
            project_id=project_id,
            title="Weekly Progress Report Submitted",
            message=f"{user.full_name} submitted Week {data.week_number} report for '{project.title}'.",
            notification_type="WEEKLY_REPORT_SUBMITTED",
            link=f"/projects/{project_id}/updates"
        )

    await db.commit()
    await db.refresh(report)
    return report

async def review_weekly_report(
    db: AsyncSession,
    report_id: str,
    review: WeeklyUpdateReviewRequest,
    teacher: User
) -> WeeklyUpdate:
    stmt = (
        select(WeeklyUpdate)
        .options(
            selectinload(WeeklyUpdate.submitted_by),
            selectinload(WeeklyUpdate.comments).selectinload(WeeklyUpdateComment.user)
        )
        .where(WeeklyUpdate.id == report_id)
    )
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()
    if not report:
        raise NotFoundException("Weekly report not found")

    p_stmt = select(Project).where(Project.id == report.project_id)
    p_res = await db.execute(p_stmt)
    project = p_res.scalar_one_or_none()

    if teacher.role and teacher.role.name != "ADMIN":
        if project.teacher_id != teacher.id:
            raise ForbiddenException("Only the supervising teacher can review this report")

    report.status = review.decision # APPROVED or CHANGES_REQUESTED

    # Add review feedback comment
    comment = WeeklyUpdateComment(
        weekly_update_id=report.id,
        user_id=teacher.id,
        comment=f"[{review.decision}] {review.comment}"
    )
    db.add(comment)

    # Notify student submitter
    await create_notification(
        db=db,
        user_id=report.submitted_by_id,
        project_id=report.project_id,
        title=f"Weekly Report {review.decision.replace('_', ' ').title()}",
        message=f"Professor {teacher.full_name} reviewed Week {report.week_number} report: {review.comment[:80]}...",
        notification_type="REPORT_REVIEWED",
        link=f"/projects/{report.project_id}/updates"
    )

    await db.commit()
    await db.refresh(report)
    return report

async def add_weekly_update_comment(
    db: AsyncSession,
    report_id: str,
    comment_text: str,
    user: User
) -> WeeklyUpdateComment:
    report = await get_weekly_report(db, report_id)
    comment = WeeklyUpdateComment(
        weekly_update_id=report.id,
        user_id=user.id,
        comment=comment_text
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    return comment
