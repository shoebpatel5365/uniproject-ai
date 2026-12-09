from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.api.deps import get_current_user, verify_project_membership
from app.models.user import User
from app.models.project import Project
from app.models.ai import AIInsight
from app.schemas.ai import (
    AIChatRequest, AIChatResponse, AIInsightResponse,
    GlobalAIChatRequest, GlobalAIChatResponse
)
from app.services.ai_service import (
    query_project_rag_assistant, generate_project_insights,
    query_global_erp_copilot
)

router = APIRouter(tags=["AI & RAG Assistant"])

@router.post("/ai/copilot", response_model=GlobalAIChatResponse)
async def ask_global_copilot(
    data: GlobalAIChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Institutional AI Copilot for Students and Faculty Supervisors."""
    return await query_global_erp_copilot(db, current_user, data)

@router.post("/projects/{id}/ai/chat", response_model=AIChatResponse)
async def ask_project_assistant(
    id: str,
    data: AIChatRequest,
    project: Project = Depends(verify_project_membership),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await query_project_rag_assistant(db, id, data.question, current_user, data.session_id)

@router.get("/projects/{id}/ai/insights", response_model=List[AIInsightResponse])
async def get_insights(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(AIInsight)
        .where(AIInsight.project_id == id)
        .order_by(AIInsight.created_at.desc())
    )
    res = await db.execute(stmt)
    insights = list(res.scalars().all())
    if not insights:
        insights = await generate_project_insights(db, id)
    return insights

@router.post("/projects/{id}/ai/insights/refresh", response_model=List[AIInsightResponse])
async def refresh_insights(
    id: str,
    project: Project = Depends(verify_project_membership),
    db: AsyncSession = Depends(get_db)
):
    return await generate_project_insights(db, id)
