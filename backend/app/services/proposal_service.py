import uuid
from typing import List, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from sqlalchemy.orm import selectinload

from app.core.exceptions import ValidationException, NotFoundException, ForbiddenException
from app.models.user import User
from app.models.proposal import ProjectProposal, ProposalReview, ProposalHistory
from app.models.project import Project, ProjectGroup, ProjectMember, ProjectEvent
from app.models.communication import Conversation, ConversationMember
from app.schemas.proposal import ProposalCreate, ProposalUpdate, ProposalReviewRequest
from app.services.notification_service import create_notification, create_audit_log

async def get_student_active_proposals_count(db: AsyncSession, student_id: str) -> int:
    stmt = (
        select(func.count(ProjectProposal.id))
        .where(
            ProjectProposal.student_id == student_id,
            ProjectProposal.status.in_(["DRAFT", "SUBMITTED", "UNDER_REVIEW", "REVISION_REQUESTED"])
        )
    )
    res = await db.execute(stmt)
    return res.scalar_one() or 0

async def create_proposal(db: AsyncSession, student_id: str, data: ProposalCreate) -> ProjectProposal:
    active_count = await get_student_active_proposals_count(db, student_id)
    if active_count >= 3:
        raise ValidationException("You cannot have more than 3 active project proposals at a time.")

    proposal = ProjectProposal(
        student_id=student_id,
        title=data.title,
        abstract=data.abstract,
        problem_statement=data.problem_statement,
        proposed_solution=data.proposed_solution,
        objectives=data.objectives,
        technologies=data.technologies,
        expected_outcome=data.expected_outcome,
        innovation=data.innovation,
        estimated_duration=data.estimated_duration or "6 Months",
        required_resources=data.required_resources,
        category=data.category or "Computer Science",
        department_id=data.department_id,
        preferred_teacher_id=data.preferred_teacher_id,
        alternative_teacher_id=data.alternative_teacher_id,
        status="DRAFT"
    )
    db.add(proposal)
    await db.flush()

    history = ProposalHistory(
        proposal_id=proposal.id,
        actor_id=student_id,
        action="PROPOSAL_CREATED",
        previous_status=None,
        new_status="DRAFT"
    )
    db.add(history)
    
    await create_audit_log(
        db=db,
        action="PROPOSAL_CREATED",
        resource_type="PROPOSAL",
        resource_id=proposal.id,
        user_id=student_id
    )

    await db.commit()
    await db.refresh(proposal)
    return proposal

async def submit_proposal(db: AsyncSession, proposal_id: str, student_id: str) -> ProjectProposal:
    stmt = select(ProjectProposal).where(ProjectProposal.id == proposal_id)
    res = await db.execute(stmt)
    proposal = res.scalar_one_or_none()

    if not proposal:
        raise NotFoundException("Proposal not found")
    if proposal.student_id != student_id:
        raise ForbiddenException("Only the authoring student can submit this proposal")
    if proposal.status not in ["DRAFT", "REVISION_REQUESTED"]:
        raise ValidationException(f"Cannot submit proposal with status '{proposal.status}'")

    prev_status = proposal.status
    proposal.status = "SUBMITTED"

    history = ProposalHistory(
        proposal_id=proposal.id,
        actor_id=student_id,
        action="PROPOSAL_SUBMITTED",
        previous_status=prev_status,
        new_status="SUBMITTED"
    )
    db.add(history)

    # Notify preferred teacher
    if proposal.preferred_teacher_id:
        await create_notification(
            db=db,
            user_id=proposal.preferred_teacher_id,
            title="New Project Proposal Submitted",
            message=f"Proposal '{proposal.title}' has been submitted for your review.",
            notification_type="PROPOSAL_SUBMITTED",
            link=f"/teacher/proposals/{proposal.id}"
        )

    await create_audit_log(
        db=db,
        action="PROPOSAL_SUBMITTED",
        resource_type="PROPOSAL",
        resource_id=proposal.id,
        user_id=student_id
    )

    await db.commit()
    await db.refresh(proposal)
    return proposal

async def review_proposal_transactional(
    db: AsyncSession,
    proposal_id: str,
    reviewer: User,
    review_req: ProposalReviewRequest
) -> ProjectProposal:
    """
    CRITICAL TRANSACTION:
    Approves or rejects or requests revisions. If APPROVED, atomically creates:
    - Project
    - ProjectGroup
    - ProjectMember (Leader)
    - ProjectMember (Supervisor)
    - ProjectEvent
    - Conversation (Chat Room)
    - Notification
    - AuditLog
    All in ONE database transaction.
    """
    stmt = (
        select(ProjectProposal)
        .options(
            selectinload(ProjectProposal.student),
            selectinload(ProjectProposal.reviews),
            selectinload(ProjectProposal.history)
        )
        .where(ProjectProposal.id == proposal_id)
    )
    res = await db.execute(stmt)
    proposal = res.scalar_one_or_none()

    if not proposal:
        raise NotFoundException("Proposal not found")

    reviewer_role = reviewer.role.name if reviewer.role else ""
    if reviewer_role not in ["TEACHER", "ADMIN"]:
        raise ForbiddenException("Only faculty members or administrators can review and monitor proposals.")

    if proposal.status not in ["SUBMITTED", "UNDER_REVIEW", "REVISION_REQUESTED"]:
        raise ValidationException(f"Cannot review proposal in status '{proposal.status}'")

    prev_status = proposal.status
    decision = review_req.decision # APPROVED, REJECTED, REVISION_REQUESTED
    proposal.status = decision

    review = ProposalReview(
        proposal_id=proposal.id,
        reviewer_id=reviewer.id,
        decision=decision,
        comments=review_req.comments
    )
    db.add(review)

    history = ProposalHistory(
        proposal_id=proposal.id,
        actor_id=reviewer.id,
        action=f"PROPOSAL_{decision}",
        previous_status=prev_status,
        new_status=decision
    )
    db.add(history)

    if decision == "APPROVED":
        # 1. Instantiate Project
        project = Project(
            proposal_id=proposal.id,
            title=proposal.title,
            description=proposal.proposed_solution,
            department_id=proposal.department_id,
            teacher_id=reviewer.id,
            status="ACTIVE",
            health_score=100.0
        )
        db.add(project)
        await db.flush()

        # 2. Instantiate Project Group
        group = ProjectGroup(
            project_id=project.id,
            name=f"{proposal.title} Team",
            leader_id=proposal.student_id
        )
        db.add(group)

        # 3. Add Student as LEADER
        leader_member = ProjectMember(
            project_id=project.id,
            user_id=proposal.student_id,
            role="LEADER"
        )
        db.add(leader_member)

        # 4. Add Teacher as SUPERVISOR
        teacher_member = ProjectMember(
            project_id=project.id,
            user_id=reviewer.id,
            role="SUPERVISOR"
        )
        db.add(teacher_member)

        # 5. Create default Project Chat Conversation
        conv = Conversation(
            project_id=project.id,
            type="PROJECT",
            title=f"General Discussion - {proposal.title}"
        )
        db.add(conv)
        await db.flush()

        conv_mem_student = ConversationMember(conversation_id=conv.id, user_id=proposal.student_id)
        conv_mem_teacher = ConversationMember(conversation_id=conv.id, user_id=reviewer.id)
        db.add(conv_mem_student)
        db.add(conv_mem_teacher)

        # 6. Create Project Event
        event = ProjectEvent(
            project_id=project.id,
            actor_id=reviewer.id,
            event_type="PROJECT_CREATED",
            description=f"Project automatically instantiated from approved proposal '{proposal.title}'.",
            metadata_json={"proposal_id": proposal.id, "approved_by": reviewer.id}
        )
        db.add(event)

        # 7. Notify Student Leader
        await create_notification(
            db=db,
            user_id=proposal.student_id,
            project_id=project.id,
            title="Congratulations! Your Project Proposal was Approved",
            message=f"Professor {reviewer.full_name} approved your proposal '{proposal.title}'. Your project and team workspace have been created!",
            notification_type="PROPOSAL_APPROVED",
            link=f"/projects/{project.id}"
        )

        await create_audit_log(
            db=db,
            action="PROPOSAL_APPROVED_PROJECT_CREATED",
            resource_type="PROJECT",
            resource_id=project.id,
            user_id=reviewer.id,
            metadata_json={"proposal_id": proposal.id, "leader_id": proposal.student_id}
        )
    elif decision == "REVISION_REQUESTED":
        await create_notification(
            db=db,
            user_id=proposal.student_id,
            title="Revision Requested on Project Proposal",
            message=f"Professor {reviewer.full_name} requested revisions on '{proposal.title}': {review_req.comments[:100]}...",
            notification_type="PROPOSAL_REVISION_REQUESTED",
            link=f"/student/proposals/{proposal.id}"
        )
        await create_audit_log(
            db=db,
            action="PROPOSAL_REVISION_REQUESTED",
            resource_type="PROPOSAL",
            resource_id=proposal.id,
            user_id=reviewer.id
        )
    elif decision == "REJECTED":
        await create_notification(
            db=db,
            user_id=proposal.student_id,
            title="Project Proposal Not Approved",
            message=f"Proposal '{proposal.title}' was rejected by {reviewer.full_name}.",
            notification_type="PROPOSAL_REJECTED",
            link=f"/student/proposals/{proposal.id}"
        )
        await create_audit_log(
            db=db,
            action="PROPOSAL_REJECTED",
            resource_type="PROPOSAL",
            resource_id=proposal.id,
            user_id=reviewer.id
        )

    await db.commit()
    await db.refresh(proposal)
    return proposal

async def claim_proposal_supervision(db: AsyncSession, proposal_id: str, teacher: User) -> ProjectProposal:
    """Allow a faculty member to directly decide to monitor and officially supervise a student group."""
    role_name = teacher.role.name if teacher.role else ""
    if role_name not in ["TEACHER", "ADMIN"]:
        raise ForbiddenException("Only faculty members or administrators can select and monitor student groups.")

    review_req = ProposalReviewRequest(
        decision="APPROVED",
        comments=f"Prof. {teacher.full_name} has officially selected and assigned themselves to supervise and monitor this student group."
    )
    return await review_proposal_transactional(db, proposal_id, teacher, review_req)
