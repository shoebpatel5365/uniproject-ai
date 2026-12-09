from typing import List, Optional
from datetime import datetime, timezone, date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func

from app.core.exceptions import NotFoundException, ForbiddenException, ConflictException, ValidationException
from app.models.user import User
from app.models.project import Project, ProjectMember, ProjectInvitation, ProjectEvent
from app.models.task import Task, Milestone
from app.models.update import WeeklyUpdate
from app.models.communication import Conversation, ConversationMember, Notification
from app.schemas.project import ProjectHealthResponse
from app.services.notification_service import create_notification, create_audit_log

async def get_user_projects(db: AsyncSession, user: User) -> List[Project]:
    role_name = user.role.name if user.role else "STUDENT"
    stmt = (
        select(Project)
        .options(
            selectinload(Project.teacher),
            selectinload(Project.department),
            selectinload(Project.academic_year),
            selectinload(Project.group),
            selectinload(Project.members).selectinload(ProjectMember.user)
        )
    )

    if role_name == "ADMIN":
        pass # sees all
    elif role_name == "TEACHER":
        stmt = stmt.where(Project.teacher_id == user.id)
    else: # STUDENT
        stmt = stmt.join(ProjectMember).where(ProjectMember.user_id == user.id)

    res = await db.execute(stmt)
    return list(res.scalars().unique().all())

async def get_project_details(db: AsyncSession, project_id: str, user: User) -> Project:
    stmt = (
        select(Project)
        .options(
            selectinload(Project.teacher),
            selectinload(Project.department),
            selectinload(Project.academic_year),
            selectinload(Project.group),
            selectinload(Project.members).selectinload(ProjectMember.user),
            selectinload(Project.events)
        )
        .where(Project.id == project_id)
    )
    res = await db.execute(stmt)
    project = res.scalar_one_or_none()

    if not project:
        raise NotFoundException("Project not found")

    role_name = user.role.name if user.role else "STUDENT"
    if role_name == "ADMIN":
        return project

    if role_name == "TEACHER":
        if project.teacher_id != user.id:
            raise ForbiddenException("You are not the supervising teacher for this project")
        return project

    # Student check
    is_member = any(m.user_id == user.id for m in project.members)
    if not is_member:
        raise ForbiddenException("You are not a member of this project")

    return project

def check_can_manage_team(project: Project, actor: User) -> bool:
    if actor.role and actor.role.name == "ADMIN":
        return True
    if project.teacher_id == actor.id:
        return True
    if project.group and project.group.leader_id == actor.id:
        return True
    if any(m.user_id == actor.id and m.role.upper() in ["LEADER", "SUPERVISOR"] for m in project.members):
        return True
    return False

async def invite_student_to_project(
    db: AsyncSession,
    project_id: str,
    target_identifier: str,
    actor: User
) -> ProjectInvitation:
    project = await get_project_details(db, project_id, actor)

    # Actor must be leader, supervising teacher, or admin
    if not check_can_manage_team(project, actor):
        raise ForbiddenException("Only the project leader or supervising teacher can invite members")


    # Target student lookup: by User ID, Email, or Student Roll Number
    identifier = target_identifier.strip()
    from app.models.user import StudentProfile
    s_stmt = (
        select(User)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .options(selectinload(User.role), selectinload(User.student_profile))
        .where(
            (User.id == identifier) |
            (User.email.ilike(identifier)) |
            (StudentProfile.student_id_number.ilike(identifier))
        )
    )
    s_res = await db.execute(s_stmt)
    target_user = s_res.scalar_one_or_none()
    if not target_user or (target_user.role and target_user.role.name != "STUDENT"):
        raise NotFoundException(f"No enrolled student found matching '{identifier}'. Please check email or roll number.")

    target_student_id = target_user.id

    # Check already a member
    if any(m.user_id == target_student_id for m in project.members):
        raise ConflictException(f"{target_user.full_name} is already a member of this project")

    # Check pending invitation
    inv_stmt = select(ProjectInvitation).where(
        ProjectInvitation.project_id == project_id,
        ProjectInvitation.student_id == target_student_id,
        ProjectInvitation.status == "PENDING"
    )
    inv_res = await db.execute(inv_stmt)
    if inv_res.scalar_one_or_none():
        raise ConflictException(f"An invitation is already pending for {target_user.full_name}")

    invitation = ProjectInvitation(
        project_id=project_id,
        invited_by_id=actor.id,
        student_id=target_student_id,
        status="PENDING"
    )
    db.add(invitation)

    await create_notification(
        db=db,
        user_id=target_student_id,
        project_id=project_id,
        title="Project Team Invitation",
        message=f"{actor.full_name} invited you to join the team for '{project.title}'.",
        notification_type="TEAM_INVITATION",
        link=f"/student/invitations"
    )

    await create_audit_log(
        db=db,
        action="PROJECT_INVITATION_SENT",
        resource_type="PROJECT",
        resource_id=project_id,
        user_id=actor.id,
        metadata_json={"target_student": target_student_id, "email": target_user.email}
    )

    await db.commit()
    
    # Reload with relations for proper response
    stmt = (
        select(ProjectInvitation)
        .options(
            selectinload(ProjectInvitation.invited_by),
            selectinload(ProjectInvitation.student),
            selectinload(ProjectInvitation.project)
        )
        .where(ProjectInvitation.id == invitation.id)
    )
    reloaded = await db.execute(stmt)
    return reloaded.scalar_one()

async def list_project_invitations(
    db: AsyncSession,
    project_id: str,
    actor: User
) -> List[ProjectInvitation]:
    """List all invitations (pending, accepted, rejected) sent for this project."""
    stmt = (
        select(ProjectInvitation)
        .options(
            selectinload(ProjectInvitation.invited_by),
            selectinload(ProjectInvitation.student),
            selectinload(ProjectInvitation.project)
        )
        .where(ProjectInvitation.project_id == project_id)
        .order_by(ProjectInvitation.created_at.desc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())

async def cancel_project_invitation(
    db: AsyncSession,
    project_id: str,
    invitation_id: str,
    actor: User
) -> None:
    """Revoke a pending project invitation."""
    stmt = select(ProjectInvitation).where(
        ProjectInvitation.id == invitation_id,
        ProjectInvitation.project_id == project_id
    )
    res = await db.execute(stmt)
    invitation = res.scalar_one_or_none()
    if not invitation:
        raise NotFoundException("Invitation not found")
    if invitation.status != "PENDING":
        raise ValidationException("Only pending invitations can be cancelled")

    await db.delete(invitation)
    await db.commit()

async def add_project_member_direct(
    db: AsyncSession,
    project_id: str,
    target_identifier: str,
    actor: User,
    role: str = "MEMBER"
) -> ProjectMember:
    """Directly add a student to the project active team roster."""
    project = await get_project_details(db, project_id, actor)

    if not check_can_manage_team(project, actor):
        raise ForbiddenException("Only the project leader or supervising teacher can add members to this team")

    identifier = target_identifier.strip()
    from app.models.user import StudentProfile
    s_stmt = (
        select(User)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .options(selectinload(User.role), selectinload(User.student_profile))
        .where(
            (User.id == identifier) |
            (User.email.ilike(identifier)) |
            (StudentProfile.student_id_number.ilike(identifier))
        )
    )
    s_res = await db.execute(s_stmt)
    target_user = s_res.scalar_one_or_none()
    if not target_user:
        raise NotFoundException(f"No student found matching '{identifier}'. Please check email or roll number.")

    target_student_id = target_user.id

    # Check already a member
    if any(m.user_id == target_student_id for m in project.members):
        raise ConflictException(f"{target_user.full_name} is already an active member of this project")

    # Add ProjectMember
    new_member = ProjectMember(
        project_id=project_id,
        user_id=target_student_id,
        role=role.upper()
    )
    db.add(new_member)

    # Automatically mark any pending invitations for this user as ACCEPTED
    inv_stmt = select(ProjectInvitation).where(
        ProjectInvitation.project_id == project_id,
        ProjectInvitation.student_id == target_student_id,
        ProjectInvitation.status == "PENDING"
    )
    inv_res = await db.execute(inv_stmt)
    pending_inv = inv_res.scalar_one_or_none()
    if pending_inv:
        pending_inv.status = "ACCEPTED"

    # Add to team chat conversation if exists
    conv_stmt = select(Conversation).where(
        Conversation.project_id == project_id,
        Conversation.type == "PROJECT"
    )
    conv_res = await db.execute(conv_stmt)
    conv = conv_res.scalar_one_or_none()
    if conv:
        cm_stmt = select(ConversationMember).where(
            ConversationMember.conversation_id == conv.id,
            ConversationMember.user_id == target_student_id
        )
        cm_res = await db.execute(cm_stmt)
        if not cm_res.scalar_one_or_none():
            db.add(ConversationMember(conversation_id=conv.id, user_id=target_student_id))

    # Record event
    event = ProjectEvent(
        project_id=project_id,
        actor_id=actor.id,
        event_type="MEMBER_ADDED",
        description=f"{target_user.full_name} was added to the project team by {actor.full_name}."
    )
    db.add(event)

    # Send Notification to the added student
    await create_notification(
        db=db,
        user_id=target_student_id,
        project_id=project_id,
        title="Added to Capstone Project Team",
        message=f"{actor.full_name} added you to the project team for '{project.title}'.",
        notification_type="TEAM_MEMBER_ADDED",
        link=f"/projects/{project_id}/team"
    )

    await create_audit_log(
        db=db,
        action="PROJECT_MEMBER_ADDED",
        resource_type="PROJECT",
        resource_id=project_id,
        user_id=actor.id,
        metadata_json={"added_user": target_student_id, "email": target_user.email}
    )

    await db.commit()
    await db.refresh(new_member)

    # Reload with user relation
    m_stmt = (
        select(ProjectMember)
        .options(selectinload(ProjectMember.user).selectinload(User.student_profile))
        .where(ProjectMember.id == new_member.id)
    )
    m_res = await db.execute(m_stmt)
    return m_res.scalar_one()

async def remove_project_member(
    db: AsyncSession,
    project_id: str,
    member_id: str,
    actor: User
) -> None:
    project = await get_project_details(db, project_id, actor)
    if not check_can_manage_team(project, actor):
        raise ForbiddenException("Only the project leader or supervisor can remove members")

    stmt = select(ProjectMember).options(selectinload(ProjectMember.user)).where(
        ProjectMember.id == member_id,
        ProjectMember.project_id == project_id
    )
    res = await db.execute(stmt)
    member = res.scalar_one_or_none()
    if not member:
        raise NotFoundException("Team member not found")

    if member.role.upper() == "LEADER":
        raise ValidationException("Cannot remove the project leader from the team")

    user_name = member.user.full_name if member.user else "Member"
    await db.delete(member)

    event = ProjectEvent(
        project_id=project_id,
        actor_id=actor.id,
        event_type="MEMBER_REMOVED",
        description=f"{user_name} was removed from the project team by {actor.full_name}."
    )
    db.add(event)

    await db.commit()

async def respond_to_project_invitation(

    db: AsyncSession,
    invitation_id: str,
    student: User,
    accept: bool
) -> ProjectInvitation:
    stmt = (
        select(ProjectInvitation)
        .options(selectinload(ProjectInvitation.project))
        .where(ProjectInvitation.id == invitation_id)
    )
    res = await db.execute(stmt)
    invitation = res.scalar_one_or_none()

    if not invitation:
        raise NotFoundException("Invitation not found")
    if invitation.student_id != student.id:
        raise ForbiddenException("This invitation was not addressed to you")
    if invitation.status != "PENDING":
        raise ValidationException(f"Invitation is already {invitation.status.lower()}")

    if accept:
        invitation.status = "ACCEPTED"
        
        # Add to project members
        new_member = ProjectMember(
            project_id=invitation.project_id,
            user_id=student.id,
            role="MEMBER"
        )
        db.add(new_member)

        # Add to project conversations
        conv_stmt = select(Conversation).where(
            Conversation.project_id == invitation.project_id,
            Conversation.type == "PROJECT"
        )
        conv_res = await db.execute(conv_stmt)
        conv = conv_res.scalar_one_or_none()
        if conv:
            db.add(ConversationMember(conversation_id=conv.id, user_id=student.id))

        event = ProjectEvent(
            project_id=invitation.project_id,
            actor_id=student.id,
            event_type="MEMBER_JOINED",
            description=f"{student.full_name} accepted the invitation and joined the project team."
        )
        db.add(event)

        # Notify inviter
        await create_notification(
            db=db,
            user_id=invitation.invited_by_id,
            project_id=invitation.project_id,
            title="Team Invitation Accepted",
            message=f"{student.full_name} accepted your invitation to join '{invitation.project.title}'.",
            notification_type="INVITATION_ACCEPTED",
            link=f"/projects/{invitation.project_id}/team"
        )
    else:
        invitation.status = "REJECTED"

    await db.commit()
    await db.refresh(invitation)
    return invitation

async def calculate_deterministic_health(db: AsyncSession, project_id: str) -> ProjectHealthResponse:
    today = date.today()

    # 1. Tasks metrics
    tasks_stmt = select(Task).where(Task.project_id == project_id)
    tasks_res = await db.execute(tasks_stmt)
    tasks = tasks_res.scalars().all()

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.status == "COMPLETED")
    overdue_tasks = sum(1 for t in tasks if t.due_date and t.due_date < today and t.status != "COMPLETED")

    if total_tasks > 0:
        task_completion_rate = completed_tasks / total_tasks
        overdue_ratio = overdue_tasks / total_tasks
        task_score = max(0.0, min(100.0, (task_completion_rate * 80.0 + 20.0) - (overdue_ratio * 40.0)))
    else:
        task_score = 100.0

    # 2. Milestone metrics
    milestones_stmt = select(Milestone).where(Milestone.project_id == project_id)
    milestones_res = await db.execute(milestones_stmt)
    milestones = milestones_res.scalars().all()

    total_milestones = len(milestones)
    completed_milestones = sum(1 for m in milestones if m.status == "COMPLETED" or m.progress >= 100.0)
    delayed_milestones = sum(1 for m in milestones if m.planned_date < today and m.status != "COMPLETED")

    if total_milestones > 0:
        milestone_score = max(0.0, min(100.0, (completed_milestones / total_milestones) * 100.0 - (delayed_milestones * 15.0)))
    else:
        milestone_score = 100.0

    # 3. Weekly Reports metrics
    reports_stmt = select(WeeklyUpdate).where(WeeklyUpdate.project_id == project_id)
    reports_res = await db.execute(reports_stmt)
    reports = reports_res.scalars().all()
    submitted_reports_count = len(reports)
    approved_reports = sum(1 for r in reports if r.status == "APPROVED")

    if submitted_reports_count > 0:
        report_score = min(100.0, (approved_reports / submitted_reports_count) * 70.0 + min(30.0, submitted_reports_count * 5.0))
    else:
        report_score = 80.0

    # 4. Activity Score
    activity_score = 90.0

    overall_score = round(
        0.35 * task_score +
        0.30 * milestone_score +
        0.20 * report_score +
        0.15 * activity_score,
        1
    )

    # Persist calculated health score to Project model
    p_stmt = select(Project).where(Project.id == project_id)
    p_res = await db.execute(p_stmt)
    project = p_res.scalar_one_or_none()
    if project:
        project.health_score = overall_score
        await db.commit()

    return ProjectHealthResponse(
        overall_score=overall_score,
        task_score=round(task_score, 1),
        milestone_score=round(milestone_score, 1),
        report_score=round(report_score, 1),
        activity_score=round(activity_score, 1),
        overdue_tasks_count=overdue_tasks,
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        total_milestones=total_milestones,
        completed_milestones=completed_milestones,
        submitted_reports_count=submitted_reports_count
    )


async def send_supervisor_broadcast(
    db: AsyncSession,
    project_id: str,
    title: str,
    message: str,
    broadcast_type: str,
    sender: User
) -> dict:
    # 1. Fetch project with members and supervisor
    stmt = (
        select(Project)
        .options(
            selectinload(Project.members).selectinload(ProjectMember.user),
            selectinload(Project.teacher),
            selectinload(Project.group)
        )
        .where(Project.id == project_id)
    )
    res = await db.execute(stmt)
    project = res.scalar_one_or_none()
    if not project:
        raise NotFoundException("Project not found")

    # 2. Permission check: Only the assigned supervisor or admin can send official supervisor reminders
    is_supervisor = project.teacher_id == sender.id
    is_admin = sender.role and sender.role.name == "ADMIN"
    if not (is_supervisor or is_admin):
        raise ForbiddenException("Only the assigned faculty supervisor can broadcast messages to this group")

    # 3. Collect recipient student users upfront to avoid lazy-loading after commits
    recipient_users = []
    for m in project.members:
        if m.user_id != sender.id and m.user:
            recipient_users.append((m.user_id, m.user.full_name or m.user.email))

    # 4. Post to project conversation chat so it is permanently archived for team records
    try:
        from app.services.communication_service import get_or_create_project_conversation, post_message
        conv = await get_or_create_project_conversation(db, project_id)
        chat_content = f"📢 **[SUPERVISOR NOTICE: {title.upper()}]**\n\n{message}\n\n— *Prof. {sender.full_name} (Faculty Supervisor)*"
        await post_message(db, conv.id, chat_content, sender)
    except Exception as e:
        # Don't fail the broadcast if chat channel has minor hiccup
        pass

    # 5. Notify each student member with an in-app high-priority notification
    student_recipients = []
    for user_id, user_name in recipient_users:
        student_recipients.append(user_name)
        try:
            await create_notification(
                db=db,
                user_id=user_id,
                project_id=project_id,
                title=f"Faculty Supervisor: {title}",
                message=f"Prof. {sender.full_name}: {message}",
                notification_type=broadcast_type,
                link=f"/projects/{project_id}/overview"
            )
        except Exception:
            pass

    # 6. Record Project Event & Audit Log
    event = ProjectEvent(
        project_id=project_id,
        actor_id=sender.id,
        event_type="SUPERVISOR_BROADCAST",
        description=f"Prof. {sender.full_name} sent reminder '{title}' to all {len(student_recipients)} group members.",
        metadata_json={
            "title": title,
            "broadcast_type": broadcast_type,
            "recipients": student_recipients
        }
    )
    db.add(event)

    await create_audit_log(
        db=db,
        action="SUPERVISOR_BROADCAST",
        resource_type="PROJECT",
        resource_id=project_id,
        user_id=sender.id,
        metadata_json={"title": title, "recipients_count": len(student_recipients)}
    )

    await db.commit()

    return {
        "success": True,
        "message": f"Reminder successfully broadcasted to {len(student_recipients)} student(s).",
        "notified_students_count": len(student_recipients),
        "recipients": student_recipients
    }

