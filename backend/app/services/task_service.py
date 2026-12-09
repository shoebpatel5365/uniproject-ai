from typing import List, Optional
from datetime import datetime, timezone, date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundException, ForbiddenException
from app.models.user import User
from app.models.task import Milestone, Task, TaskComment, TaskHistory
from app.models.project import Project, ProjectMember, ProjectEvent
from app.schemas.task import MilestoneCreate, MilestoneUpdate, TaskCreate, TaskUpdate, TaskCommentCreate
from app.services.notification_service import create_notification, create_audit_log

async def recalculate_milestone_progress(db: AsyncSession, milestone_id: str) -> None:
    stmt = select(Milestone).where(Milestone.id == milestone_id)
    res = await db.execute(stmt)
    milestone = res.scalar_one_or_none()
    if not milestone:
        return

    tasks_stmt = select(Task).where(Task.milestone_id == milestone_id)
    tasks_res = await db.execute(tasks_stmt)
    tasks = tasks_res.scalars().all()

    if tasks:
        completed = sum(1 for t in tasks if t.status == "COMPLETED")
        milestone.progress = round((completed / len(tasks)) * 100.0, 1)
        if milestone.progress >= 100.0:
            milestone.status = "COMPLETED"
            milestone.actual_completion_date = date.today()
        elif milestone.status == "COMPLETED" and milestone.progress < 100.0:
            milestone.status = "IN_PROGRESS"
    await db.flush()

async def list_project_milestones(db: AsyncSession, project_id: str) -> List[Milestone]:
    stmt = (
        select(Milestone)
        .where(Milestone.project_id == project_id)
        .order_by(Milestone.planned_date.asc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

async def create_milestone(db: AsyncSession, project_id: str, data: MilestoneCreate, actor: User) -> Milestone:
    milestone = Milestone(
        project_id=project_id,
        title=data.title,
        description=data.description,
        planned_date=data.planned_date,
        status="PENDING",
        progress=0.0
    )
    db.add(milestone)

    event = ProjectEvent(
        project_id=project_id,
        actor_id=actor.id,
        event_type="MILESTONE_CREATED",
        description=f"Milestone '{data.title}' scheduled for {data.planned_date}."
    )
    db.add(event)

    await db.commit()
    await db.refresh(milestone)
    return milestone

async def update_milestone(db: AsyncSession, milestone_id: str, data: MilestoneUpdate, actor: User) -> Milestone:
    stmt = select(Milestone).where(Milestone.id == milestone_id)
    res = await db.execute(stmt)
    milestone = res.scalar_one_or_none()
    if not milestone:
        raise NotFoundException("Milestone not found")

    if data.title is not None:
        milestone.title = data.title
    if data.description is not None:
        milestone.description = data.description
    if data.planned_date is not None:
        milestone.planned_date = data.planned_date
    if data.actual_completion_date is not None:
        milestone.actual_completion_date = data.actual_completion_date
    if data.status is not None:
        milestone.status = data.status
    if data.progress is not None:
        milestone.progress = data.progress

    await db.commit()
    await db.refresh(milestone)
    return milestone

async def list_project_tasks(
    db: AsyncSession,
    project_id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_user_id: Optional[str] = None
) -> List[Task]:
    stmt = (
        select(Task)
        .options(
            selectinload(Task.creator),
            selectinload(Task.assigned_user),
            selectinload(Task.milestone),
            selectinload(Task.comments).selectinload(TaskComment.user)
        )
        .where(Task.project_id == project_id)
    )
    if status:
        stmt = stmt.where(Task.status == status)
    if priority:
        stmt = stmt.where(Task.priority == priority)
    if assigned_user_id:
        stmt = stmt.where(Task.assigned_user_id == assigned_user_id)

    stmt = stmt.order_by(Task.created_at.desc())
    res = await db.execute(stmt)
    return list(res.scalars().all())

async def create_task(db: AsyncSession, project_id: str, data: TaskCreate, creator: User) -> Task:
    task = Task(
        project_id=project_id,
        milestone_id=data.milestone_id,
        title=data.title,
        description=data.description,
        creator_id=creator.id,
        assigned_user_id=data.assigned_user_id,
        priority=data.priority or "MEDIUM",
        status=data.status or "TODO",
        start_date=data.start_date,
        due_date=data.due_date,
        estimated_hours=data.estimated_hours or 0.0
    )
    db.add(task)
    await db.flush()

    if data.assigned_user_id and data.assigned_user_id != creator.id:
        await create_notification(
            db=db,
            user_id=data.assigned_user_id,
            project_id=project_id,
            title="New Task Assigned",
            message=f"You have been assigned to task: '{task.title}'",
            notification_type="TASK_ASSIGNED",
            link=f"/projects/{project_id}/tasks"
        )

    if task.milestone_id:
        await recalculate_milestone_progress(db, task.milestone_id)

    await db.commit()
    await db.refresh(task)
    return task

async def update_task(db: AsyncSession, task_id: str, data: TaskUpdate, actor: User) -> Task:
    stmt = (
        select(Task)
        .options(
            selectinload(Task.creator),
            selectinload(Task.assigned_user),
            selectinload(Task.milestone),
            selectinload(Task.comments).selectinload(TaskComment.user)
        )
        .where(Task.id == task_id)
    )
    res = await db.execute(stmt)
    task = res.scalar_one_or_none()
    if not task:
        raise NotFoundException("Task not found")

    old_status = task.status
    if data.title is not None:
        task.title = data.title
    if data.description is not None:
        task.description = data.description
    if data.milestone_id is not None:
        task.milestone_id = data.milestone_id
    if data.assigned_user_id is not None:
        task.assigned_user_id = data.assigned_user_id
    if data.priority is not None:
        task.priority = data.priority
    if data.status is not None:
        task.status = data.status
        if data.status == "COMPLETED" and not task.completion_date:
            task.completion_date = date.today()
    if data.start_date is not None:
        task.start_date = data.start_date
    if data.due_date is not None:
        task.due_date = data.due_date
    if data.estimated_hours is not None:
        task.estimated_hours = data.estimated_hours
    if data.actual_hours is not None:
        task.actual_hours = data.actual_hours

    if task.milestone_id:
        await recalculate_milestone_progress(db, task.milestone_id)

    await db.commit()
    await db.refresh(task)
    return task

async def add_task_comment(db: AsyncSession, task_id: str, content: str, user: User) -> TaskComment:
    stmt = select(Task).where(Task.id == task_id)
    res = await db.execute(stmt)
    task = res.scalar_one_or_none()
    if not task:
        raise NotFoundException("Task not found")

    comment = TaskComment(
        task_id=task_id,
        user_id=user.id,
        content=content
    )
    db.add(comment)

    # Notify assignee if different
    if task.assigned_user_id and task.assigned_user_id != user.id:
        await create_notification(
            db=db,
            user_id=task.assigned_user_id,
            project_id=task.project_id,
            title="New Comment on Task",
            message=f"{user.full_name} commented on task '{task.title}'",
            notification_type="TASK_COMMENT",
            link=f"/projects/{task.project_id}/tasks"
        )

    await db.commit()
    await db.refresh(comment)
    return comment
