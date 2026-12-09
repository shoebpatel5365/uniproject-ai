from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user, verify_project_membership
from app.models.user import User
from app.models.project import Project
from app.models.task import Milestone, Task, TaskComment
from app.schemas.task import MilestoneCreate, MilestoneUpdate, MilestoneResponse, TaskCreate, TaskUpdate, TaskResponse, TaskCommentCreate, TaskCommentResponse
from app.services.task_service import (
    list_project_milestones, create_milestone, update_milestone,
    list_project_tasks, create_task, update_task, add_task_comment
)

router = APIRouter(tags=["Tasks & Milestones"])

@router.get("/projects/{id}/milestones", response_model=List[MilestoneResponse])
async def get_milestones(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await list_project_milestones(db, id)

@router.post("/projects/{id}/milestones", response_model=MilestoneResponse)
async def create_new_milestone(
    id: str,
    data: MilestoneCreate,
    project: Project = Depends(verify_project_membership),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await create_milestone(db, id, data, current_user)

@router.put("/milestones/{milestone_id}", response_model=MilestoneResponse)
async def update_existing_milestone(
    milestone_id: str,
    data: MilestoneUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await update_milestone(db, milestone_id, data, current_user)

@router.get("/projects/{id}/tasks", response_model=List[TaskResponse])
async def get_tasks(
    id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_user_id: Optional[str] = None,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await list_project_tasks(db, id, status, priority, assigned_user_id)

@router.post("/projects/{id}/tasks", response_model=TaskResponse)
async def create_new_task(
    id: str,
    data: TaskCreate,
    project: Project = Depends(verify_project_membership),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await create_task(db, id, data, current_user)

@router.put("/tasks/{task_id}", response_model=TaskResponse)
async def update_existing_task(
    task_id: str,
    data: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await update_task(db, task_id, data, current_user)

@router.post("/tasks/{task_id}/comments", response_model=TaskCommentResponse)
async def comment_on_task(
    task_id: str,
    data: TaskCommentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await add_task_comment(db, task_id, data.content, current_user)
