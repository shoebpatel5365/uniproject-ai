from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.exceptions import NotFoundException, ForbiddenException
from app.api.deps import get_current_user, require_role
from app.models.user import User
from app.models.proposal import ProjectProposal, ProposalReview, ProposalHistory
from app.schemas.proposal import ProposalCreate, ProposalUpdate, ProposalReviewRequest, ProposalResponse
from app.services.proposal_service import (
    create_proposal, submit_proposal, review_proposal_transactional, claim_proposal_supervision
)

router = APIRouter(prefix="/proposals", tags=["Project Proposals"])

@router.get("", response_model=List[ProposalResponse])
async def list_proposals(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(ProjectProposal)
        .options(
            selectinload(ProjectProposal.student),
            selectinload(ProjectProposal.preferred_teacher),
            selectinload(ProjectProposal.alternative_teacher),
            selectinload(ProjectProposal.department),
            selectinload(ProjectProposal.reviews).selectinload(ProposalReview.reviewer),
            selectinload(ProjectProposal.history).selectinload(ProposalHistory.actor)
        )
    )
    role_name = current_user.role.name if current_user.role else "STUDENT"

    if role_name == "STUDENT":
        stmt = stmt.where(ProjectProposal.student_id == current_user.id)
    # TEACHER and ADMIN can view all student proposals submitted across the institution
    # so faculty members can freely decide and select which student groups they want to monitor!

    stmt = stmt.order_by(ProjectProposal.created_at.desc())
    res = await db.execute(stmt)
    return list(res.scalars().all())

@router.post("", response_model=ProposalResponse)
async def create_new_proposal(
    data: ProposalCreate,
    current_user: User = Depends(require_role(["STUDENT"])),
    db: AsyncSession = Depends(get_db)
):
    return await create_proposal(db, current_user.id, data)

@router.get("/{id}", response_model=ProposalResponse)
async def get_proposal(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(ProjectProposal)
        .options(
            selectinload(ProjectProposal.student),
            selectinload(ProjectProposal.preferred_teacher),
            selectinload(ProjectProposal.alternative_teacher),
            selectinload(ProjectProposal.department),
            selectinload(ProjectProposal.reviews).selectinload(ProposalReview.reviewer),
            selectinload(ProjectProposal.history).selectinload(ProposalHistory.actor)
        )
        .where(ProjectProposal.id == id)
    )
    res = await db.execute(stmt)
    proposal = res.scalar_one_or_none()
    if not proposal:
        raise NotFoundException("Proposal not found")

    role_name = current_user.role.name if current_user.role else ""
    if role_name != "ADMIN":
        if role_name == "STUDENT" and proposal.student_id != current_user.id:
            raise ForbiddenException("You cannot view this proposal")
        # Faculty members can view all proposals to decide which group to monitor

    return proposal

@router.post("/{id}/submit", response_model=ProposalResponse)
async def submit_student_proposal(
    id: str,
    current_user: User = Depends(require_role(["STUDENT"])),
    db: AsyncSession = Depends(get_db)
):
    return await submit_proposal(db, id, current_user.id)

@router.post("/{id}/review", response_model=ProposalResponse)
async def review_proposal(
    id: str,
    review_req: ProposalReviewRequest,
    current_user: User = Depends(require_role(["TEACHER", "ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    return await review_proposal_transactional(db, id, current_user, review_req)

@router.post("/{id}/claim", response_model=ProposalResponse)
async def claim_supervision(
    id: str,
    current_user: User = Depends(require_role(["TEACHER", "ADMIN"])),
    db: AsyncSession = Depends(get_db)
):
    """Faculty decides to take and monitor this student group."""
    return await claim_proposal_supervision(db, id, current_user)
