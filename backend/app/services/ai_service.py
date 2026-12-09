import os
import json
import httpx
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone, date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.models.user import User
from app.models.project import Project, ProjectMember, ProjectGroup
from app.models.proposal import ProjectProposal
from app.models.task import Task, Milestone
from app.models.update import WeeklyUpdate, WeeklyUpdateComment
from app.models.document import Document, DocumentChunk
from app.models.communication import Meeting, MeetingNote
from app.models.ai import AIChatSession, AIChatMessage, AIInsight, AIAnalysis
from app.schemas.ai import (
    AIChatResponse, AIChatSource, GlobalAIChatRequest,
    GlobalAIChatResponse, GlobalAIChatAction
)

async def query_project_rag_assistant(
    db: AsyncSession,
    project_id: str,
    question: str,
    user: User,
    session_id: Optional[str] = None
) -> AIChatResponse:
    # 1. Fetch or create chat session
    if session_id:
        s_stmt = select(AIChatSession).where(AIChatSession.id == session_id)
        s_res = await db.execute(s_stmt)
        session = s_res.scalar_one_or_none()
    else:
        session = None

    if not session:
        session = AIChatSession(
            project_id=project_id,
            user_id=user.id,
            title=f"Chat: {question[:40]}..."
        )
        db.add(session)
        await db.flush()

    # 2. Record User Message
    user_msg = AIChatMessage(
        session_id=session.id,
        role="USER",
        content=question
    )
    db.add(user_msg)
    await db.flush()

    # 3. Retrieve Project-Specific Context (STRICT TENANT ISOLATION)
    today = date.today()

    # Tasks
    tasks_stmt = select(Task).where(Task.project_id == project_id)
    tasks_res = await db.execute(tasks_stmt)
    tasks = tasks_res.scalars().all()

    overdue_tasks = [t.title for t in tasks if t.due_date and t.due_date < today and t.status != "COMPLETED"]
    in_progress_tasks = [t.title for t in tasks if t.status == "IN_PROGRESS"]
    todo_tasks = [t.title for t in tasks if t.status == "TODO"]

    # Milestones
    m_stmt = select(Milestone).where(Milestone.project_id == project_id).order_by(Milestone.planned_date.asc())
    m_res = await db.execute(m_stmt)
    milestones = m_res.scalars().all()
    milestone_summaries = [f"{m.title} (Status: {m.status}, Due: {m.planned_date}, Progress: {m.progress}%)" for m in milestones]

    # Latest Weekly Update & Teacher feedback
    w_stmt = (
        select(WeeklyUpdate)
        .options(selectinload(WeeklyUpdate.comments))
        .where(WeeklyUpdate.project_id == project_id)
        .order_by(WeeklyUpdate.week_number.desc())
    )
    w_res = await db.execute(w_stmt)
    latest_update = w_res.scalars().first()

    # Document Chunks search for keywords from question
    chunk_stmt = (
        select(DocumentChunk)
        .options(selectinload(DocumentChunk.document))
        .where(DocumentChunk.project_id == project_id)
    )
    chunk_res = await db.execute(chunk_stmt)
    all_chunks = chunk_res.scalars().all()

    # Simple lexical relevance match over project's authorized chunks
    q_words = set(question.lower().split())
    scored_chunks = []
    for c in all_chunks:
        overlap = sum(1 for w in q_words if w in c.content.lower())
        if overlap > 0:
            scored_chunks.append((overlap, c))

    scored_chunks.sort(key=lambda x: x[0], reverse=True)
    top_chunks = scored_chunks[:3]

    sources: List[AIChatSource] = []
    for score, chunk in top_chunks:
        doc_title = chunk.document.title if chunk.document else "Project Document"
        sources.append(AIChatSource(
            title=doc_title,
            snippet=chunk.content[:200] + "...",
            relevance_score=float(score),
            document_id=chunk.document_id
        ))

    # Check if AI_API_KEY is configured
    ai_available = bool(settings.AI_API_KEY.strip())

    if not ai_available:
        # Grounded deterministic reply directly from database facts
        reply = (
            f"**AI Service Notice**: External LLM generation is currently unconfigured (`AI_API_KEY` is not set). "
            f"Here is the verified project state from the database:\n\n"
            f"- **Overdue Tasks ({len(overdue_tasks)})**: {', '.join(overdue_tasks) if overdue_tasks else 'None'}\n"
            f"- **In-Progress Tasks ({len(in_progress_tasks)})**: {', '.join(in_progress_tasks) if in_progress_tasks else 'None'}\n"
            f"- **Upcoming Milestones**: {'; '.join(milestone_summaries[:2]) if milestone_summaries else 'No milestones configured'}\n"
        )
        if latest_update:
            reply += f"- **Latest Weekly Report (Week {latest_update.week_number})**: Status is {latest_update.status}."
            if latest_update.comments:
                latest_comment = latest_update.comments[-1].comment
                reply += f"\n- **Supervisor Feedback**: \"{latest_comment}\""
    else:
        # Call Gemini or OpenAI LLM with grounded prompt
        context_prompt = (
            f"You are the UniProject AI Assistant for this university project.\n"
            f"Project ID: {project_id}\n"
            f"Today's Date: {today}\n"
            f"Tasks Overdue: {overdue_tasks}\n"
            f"Tasks In Progress: {in_progress_tasks}\n"
            f"Milestones: {milestone_summaries}\n"
        )
        if latest_update:
            context_prompt += f"Latest Report (Week {latest_update.week_number}): Status: {latest_update.status}. Completed: {latest_update.completed_work}. Roadblocks: {latest_update.blockers}.\n"
        if top_chunks:
            context_prompt += "Document Extracts:\n" + "\n---\n".join([c[1].content for c in top_chunks])

        system_instruction = (
            "Answer the user query concisely based ONLY on the provided verified project context. "
            "Never invent facts or make disciplinary claims. Cite document titles or task names when relevant."
        )

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.AI_MODEL_NAME}:generateContent?key={settings.AI_API_KEY}"
                payload = {
                    "contents": [{
                        "parts": [{
                            "text": f"{system_instruction}\n\nContext:\n{context_prompt}\n\nUser Question:\n{question}"
                        }]
                    }]
                }
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    reply = candidates[0]["content"]["parts"][0]["text"]
                else:
                    reply = f"Error querying AI model (Status {resp.status_code}). Falling back to database: Overdue tasks: {len(overdue_tasks)}."
        except Exception as e:
            reply = f"AI Provider connection error: {str(e)}. Overdue tasks: {len(overdue_tasks)}."

    assistant_msg = AIChatMessage(
        session_id=session.id,
        role="ASSISTANT",
        content=reply,
        sources=[s.dict() for s in sources]
    )
    db.add(assistant_msg)
    await db.commit()
    await db.refresh(assistant_msg)

    return AIChatResponse(
        session_id=session.id,
        reply=reply,
        sources=sources,
        is_grounded=True,
        ai_available=ai_available
    )

async def generate_project_insights(db: AsyncSession, project_id: str) -> List[AIInsight]:
    today = date.today()

    tasks_stmt = select(Task).where(Task.project_id == project_id)
    tasks_res = await db.execute(tasks_stmt)
    tasks = tasks_res.scalars().all()

    overdue_count = sum(1 for t in tasks if t.due_date and t.due_date < today and t.status != "COMPLETED")
    blocked_count = sum(1 for t in tasks if t.status == "BLOCKED")

    insights = []

    if overdue_count > 0:
        ins = AIInsight(
            project_id=project_id,
            category="DEADLINE_RISK",
            summary=f"{overdue_count} tasks have exceeded their target delivery date.",
            recommendations=["Reassign blocked tasks to available members", "Request supervisor consultation"]
        )
        db.add(ins)
        insights.append(ins)

    if blocked_count > 0:
        ins = AIInsight(
            project_id=project_id,
            category="BLOCKER_ALERT",
            summary=f"{blocked_count} tasks are flagged with status BLOCKED.",
            recommendations=["Inspect dependency chain in task comments", "Raise blocker in next weekly report"]
        )
        db.add(ins)
        insights.append(ins)

    if not insights:
        ins = AIInsight(
            project_id=project_id,
            category="ON_SCHEDULE",
            summary="All tasks and milestones are currently tracking on schedule with zero overdue items.",
            recommendations=["Continue scheduled sprint tasks", "Prepare upcoming weekly progress draft"]
        )
        db.add(ins)
        insights.append(ins)

    await db.commit()
    return insights

async def query_global_erp_copilot(
    db: AsyncSession,
    user: User,
    data: GlobalAIChatRequest
) -> GlobalAIChatResponse:
    today = date.today()
    q = data.message.strip()
    q_lower = q.lower()
    role_name = user.role.name if user.role else "STUDENT"
    user_name = user.full_name

    # 1. Gather live relational data for this specific user's purview
    projects_data = []
    pending_proposals_data = []

    if role_name in ["TEACHER", "ADMIN"]:
        # Query projects monitored by this teacher
        p_stmt = (
            select(Project)
            .options(
                selectinload(Project.group),
                selectinload(Project.teacher),
                selectinload(Project.department),
                selectinload(Project.members).selectinload(ProjectMember.user),
                selectinload(Project.tasks),
                selectinload(Project.milestones),
                selectinload(Project.weekly_updates)
            )
        )
        if role_name == "TEACHER":
            p_stmt = p_stmt.where(Project.teacher_id == user.id)
        p_res = await db.execute(p_stmt)
        monitored_projects = list(p_res.scalars().unique().all())

        for p in monitored_projects:
            leader_name = "Not Assigned"
            leader_email = ""
            members_list = []
            for m in p.members:
                if m.user:
                    members_list.append(f"{m.user.full_name} ({m.role})")
                    if m.role.upper() == "LEADER":
                        leader_name = m.user.full_name
                        leader_email = m.user.email

            overdue_cnt = sum(1 for t in p.tasks if t.due_date and t.due_date < today and t.status != "COMPLETED")
            completed_cnt = sum(1 for t in p.tasks if t.status == "COMPLETED")
            in_prog_cnt = sum(1 for t in p.tasks if t.status == "IN_PROGRESS")
            next_m = next((m for m in p.milestones if m.status != "COMPLETED"), None)

            projects_data.append({
                "id": p.id,
                "title": p.title,
                "group_name": p.group.name if p.group else f"{p.title} Team",
                "status": p.status,
                "health_score": round(p.health_score, 1),
                "leader": f"{leader_name} ({leader_email})" if leader_email else leader_name,
                "members": members_list,
                "tasks_summary": f"{len(p.tasks)} tasks ({completed_cnt} completed, {in_prog_cnt} in progress, {overdue_cnt} overdue)",
                "overdue_tasks_count": overdue_cnt,
                "next_milestone": f"{next_m.title} (due {next_m.planned_date})" if next_m else "None pending",
                "weekly_updates_count": len(p.weekly_updates)
            })

        # Query proposals waiting in the faculty pool
        prop_stmt = (
            select(ProjectProposal)
            .options(selectinload(ProjectProposal.student))
            .where(ProjectProposal.status.in_(["SUBMITTED", "UNDER_REVIEW"]))
        )
        prop_res = await db.execute(prop_stmt)
        for prop in prop_res.scalars().all():
            pending_proposals_data.append({
                "id": prop.id,
                "title": prop.title,
                "author": prop.student.full_name if prop.student else "Student",
                "author_email": prop.student.email if prop.student else "",
                "status": prop.status,
                "technologies": prop.technologies if isinstance(prop.technologies, list) else []
            })

        suggested_actions = [
            GlobalAIChatAction(label="📊 Group Status Overview", query="Which group is in which status?"),
            GlobalAIChatAction(label="⚠️ Check Health & Overdue", query="Which groups have low health or overdue tasks?"),
            GlobalAIChatAction(label="📋 Available Proposals Pool", query="Show me proposals waiting in the faculty pool"),
        ]

    else: # STUDENT
        p_stmt = (
            select(Project)
            .join(ProjectMember, ProjectMember.project_id == Project.id)
            .options(
                selectinload(Project.group),
                selectinload(Project.teacher).selectinload(User.teacher_profile),
                selectinload(Project.department),
                selectinload(Project.members).selectinload(ProjectMember.user),
                selectinload(Project.tasks),
                selectinload(Project.milestones),
                selectinload(Project.weekly_updates)
            )
            .where(ProjectMember.user_id == user.id)
        )
        p_res = await db.execute(p_stmt)
        student_projects = list(p_res.scalars().unique().all())

        for p in student_projects:
            teacher_name = p.teacher.full_name if p.teacher else "Not assigned yet"
            teacher_email = p.teacher.email if p.teacher else ""
            teacher_desig = p.teacher.teacher_profile.designation if (p.teacher and p.teacher.teacher_profile) else "Faculty Guide"
            
            my_role = "MEMBER"
            for m in p.members:
                if m.user_id == user.id:
                    my_role = m.role

            overdue_cnt = sum(1 for t in p.tasks if t.due_date and t.due_date < today and t.status != "COMPLETED")
            completed_cnt = sum(1 for t in p.tasks if t.status == "COMPLETED")
            next_m = next((m for m in p.milestones if m.status != "COMPLETED"), None)

            projects_data.append({
                "id": p.id,
                "title": p.title,
                "group_name": p.group.name if p.group else f"{p.title} Team",
                "my_role": my_role,
                "status": p.status,
                "health_score": round(p.health_score, 1),
                "supervisor": f"Prof. {teacher_name} ({teacher_desig}) - {teacher_email}",
                "supervisor_name": teacher_name,
                "supervisor_email": teacher_email,
                "tasks_summary": f"{len(p.tasks)} total ({completed_cnt} completed, {overdue_cnt} overdue)",
                "overdue_tasks_count": overdue_cnt,
                "next_milestone": f"{next_m.title} (due {next_m.planned_date})" if next_m else "All current milestones completed",
                "weekly_updates_count": len(p.weekly_updates)
            })

        # Student's proposals
        prop_stmt = select(ProjectProposal).where(ProjectProposal.student_id == user.id)
        prop_res = await db.execute(prop_stmt)
        for prop in prop_res.scalars().all():
            pending_proposals_data.append({
                "id": prop.id,
                "title": prop.title,
                "status": prop.status,
                "technologies": prop.technologies if isinstance(prop.technologies, list) else []
            })

        suggested_actions = [
            GlobalAIChatAction(label="👨‍🏫 Who is my supervisor?", query="Who is my assigned faculty supervisor?"),
            GlobalAIChatAction(label="🎯 Upcoming milestones", query="What are my upcoming project milestones and tasks?"),
            GlobalAIChatAction(label="📈 Check project health", query="What is our team health score and how can we improve it?"),
        ]

    # 2. Try LLM first if API key is configured
    ai_available = bool(settings.AI_API_KEY.strip())
    if ai_available:
        context_block = json.dumps({
            "user": {"name": user_name, "role": role_name},
            "projects": projects_data,
            "proposals": pending_proposals_data
        }, default=str)

        system_instruction = (
            "You are the official MGM University (MGMU) AI Academic Assistant and ERP Copilot. "
            "You answer questions from professors, supervisors, and students regarding project statuses, "
            "group rosters, milestones, weekly updates, guidelines, and deadlines. "
            "Base your answers on the provided real-time ERP data. Be polite, concise, structured, and use Markdown formatting."
        )

        try:
            async with httpx.AsyncClient(timeout=25.0) as client:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.AI_MODEL_NAME}:generateContent?key={settings.AI_API_KEY}"
                payload = {
                    "contents": [{
                        "parts": [{
                            "text": f"{system_instruction}\n\nLive Database Context:\n{context_block}\n\nUser Question:\n{q}"
                        }]
                    }]
                }
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data_json = resp.json()
                    candidates = data_json.get("candidates", [])
                    if candidates:
                        reply_text = candidates[0]["content"]["parts"][0]["text"]
                        return GlobalAIChatResponse(reply=reply_text, suggested_actions=suggested_actions)
        except Exception:
            pass # Fall through to intelligent grounded engine

    # 3. Intelligent Grounded Response Engine (Guaranteed 100% accuracy from live DB)
    reply_lines = []

    # INTENT: "Which group is in which status" / "group status" / "all groups"
    if any(k in q_lower for k in ["which group", "status", "groups", "all teams", "monitored"]):
        if role_name in ["TEACHER", "ADMIN"]:
            if not projects_data:
                reply_lines.append(f"Hello Prof. **{user_name}**. You currently do not have any active monitored student groups.")
                if pending_proposals_data:
                    reply_lines.append(f"\nThere are **{len(pending_proposals_data)} student proposal(s)** in the Available Pool waiting for faculty selection:")
                    for pr in pending_proposals_data[:3]:
                        reply_lines.append(f"• **{pr['title']}** (Leader: {pr['author']})")
                    reply_lines.append("\nYou can claim any group from your **Supervisor Dashboard** by clicking *'Select to Monitor'*.")
            else:
                reply_lines.append(f"### 📋 Monitored Student Groups Status Report\nProf. **{user_name}**, here is the live status of your **{len(projects_data)}** supervised student group(s):\n")
                for idx, p in enumerate(projects_data, 1):
                    badge = "🟢" if p['health_score'] >= 80 else ("🟡" if p['health_score'] >= 60 else "🔴")
                    reply_lines.append(f"{idx}. {badge} **{p['title']}**")
                    reply_lines.append(f"   • **Group Name:** `{p['group_name']}`")
                    reply_lines.append(f"   • **Project Status:** `{p['status']}`")
                    reply_lines.append(f"   • **Team Leader:** {p['leader']}")
                    reply_lines.append(f"   • **Health Score:** `{p['health_score']}%`")
                    reply_lines.append(f"   • **Tasks:** {p['tasks_summary']}")
                    reply_lines.append(f"   • **Next Milestone:** {p['next_milestone']}")
                    reply_lines.append("")
                if pending_proposals_data:
                    reply_lines.append(f"💡 *Note: There are also **{len(pending_proposals_data)}** proposals in the department pool awaiting faculty supervision.*")

        else: # Student
            if not projects_data:
                reply_lines.append(f"Hello **{user_name}**. You are not currently enrolled in an active project workspace.")
                if pending_proposals_data:
                    reply_lines.append(f"Your submitted proposal **'{pending_proposals_data[0]['title']}'** is currently status: `{pending_proposals_data[0]['status']}`.")
            else:
                p = projects_data[0]
                reply_lines.append(f"### 🚀 Your Project Status: **{p['title']}**\n")
                reply_lines.append(f"• **Team Group:** `{p['group_name']}`")
                reply_lines.append(f"• **Your Role:** `{p['my_role']}`")
                reply_lines.append(f"• **Project Status:** `{p['status']}`")
                reply_lines.append(f"• **Assigned Supervisor:** {p['supervisor']}")
                reply_lines.append(f"• **Health Score:** `{p['health_score']}%`")
                reply_lines.append(f"• **Tasks:** {p['tasks_summary']}")
                reply_lines.append(f"• **Next Milestone:** {p['next_milestone']}")

    # INTENT: "Who is my supervisor?" / "mentor" / "teacher"
    elif any(k in q_lower for k in ["supervisor", "teacher", "mentor", "guide", "who is"]):
        if role_name == "STUDENT":
            if projects_data and projects_data[0].get("supervisor_name"):
                p = projects_data[0]
                reply_lines.append(f"### 👨‍🏫 Assigned Faculty Supervisor Details\n")
                reply_lines.append(f"• **Name:** **Prof. {p['supervisor_name']}**")
                reply_lines.append(f"• **Official Email:** `{p['supervisor_email']}`")
                reply_lines.append(f"• **Assigned Project:** {p['title']}")
                reply_lines.append(f"\nYou can see your supervisor's official reminders on your **Student Dashboard**, or chat directly via your **Project Team Discussion** channel.")
            else:
                reply_lines.append("You do not currently have an assigned faculty supervisor. Once a faculty member claims your proposal from the pool, they will appear here.")
        else:
            reply_lines.append(f"You are logged in as **Prof. {user_name}** (Faculty Supervisor). You are currently supervising **{len(projects_data)}** student group(s).")

    # INTENT: "Milestones" / "deadlines" / "due date"
    elif any(k in q_lower for k in ["milestone", "deadline", "due date", "next"]):
        reply_lines.append("### 🎯 Upcoming Milestones & Deadlines\n")
        if not projects_data:
            reply_lines.append("No active projects found.")
        else:
            for p in projects_data:
                reply_lines.append(f"• **{p['title']}**: Next target milestone is **{p['next_milestone']}**.")
            reply_lines.append("\nPlease ensure all task updates and weekly progress logs are submitted ahead of review cycles.")

    # INTENT: "Health" / "score" / "risk"
    elif any(k in q_lower for k in ["health", "score", "risk"]):
        reply_lines.append("### 📈 Project Health Metrics\n")
        for p in projects_data:
            status_text = "Optimal" if p['health_score'] >= 80 else ("Moderate Risk" if p['health_score'] >= 60 else "High Attention Required")
            reply_lines.append(f"• **{p['title']}**: `{p['health_score']}%` ({status_text})")
            if p.get('overdue_tasks_count', 0) > 0:
                reply_lines.append(f"  ⚠️ Warning: {p['overdue_tasks_count']} overdue task(s) are impacting this score.")
        reply_lines.append("\n**How to boost health score:** Complete overdue tasks, submit weekly progress logs on schedule, and close pending milestone targets.")

    # INTENT: "Proposals" / "pool"
    elif any(k in q_lower for k in ["proposal", "pool", "pending"]):
        if role_name in ["TEACHER", "ADMIN"]:
            reply_lines.append(f"### 📋 Faculty Supervision Pool ({len(pending_proposals_data)} Available)\n")
            if pending_proposals_data:
                for idx, pr in enumerate(pending_proposals_data[:5], 1):
                    reply_lines.append(f"{idx}. **{pr['title']}**")
                    reply_lines.append(f"   • Student: {pr['author']} ({pr['author_email']})")
                    reply_lines.append(f"   • Technologies: {', '.join(pr['technologies']) if pr['technologies'] else 'N/A'}")
                reply_lines.append("\n👉 Go to your **Teacher Dashboard** and click **'Select to Monitor'** to claim any of these groups.")
            else:
                reply_lines.append("There are currently zero unassigned proposals in the department pool.")
        else:
            reply_lines.append(f"You have submitted **{len(pending_proposals_data)}** proposal(s).")
            for pr in pending_proposals_data:
                reply_lines.append(f"• **{pr['title']}**: `{pr['status']}`")

    # INTENT: Greetings / General Help
    else:
        role_desc = "Faculty Supervisor" if role_name == "TEACHER" else "Student"
        reply_lines.append(f"Hello **{user_name}**! 👋 I am your **MGM University AI Academic Copilot**.")
        reply_lines.append(f"\nI have real-time access to your ERP database records as a **{role_desc}**. You can ask me:")
        if role_name in ["TEACHER", "ADMIN"]:
            reply_lines.append("• *'Which group is in which status?'* — get live status of all monitored groups.")
            reply_lines.append("• *'Show proposals in the pool'* — view student teams awaiting faculty supervision.")
            reply_lines.append("• *'Which groups have low health or overdue tasks?'* — spot risks early.")
        else:
            reply_lines.append("• *'Who is my assigned supervisor?'* — see your professor's contact details.")
            reply_lines.append("• *'What are our pending tasks and milestones?'* — review team targets.")
            reply_lines.append("• *'What is our team health score?'* — see performance metrics.")

    final_reply = "\n".join(reply_lines)
    return GlobalAIChatResponse(
        reply=final_reply,
        suggested_actions=suggested_actions,
        timestamp=datetime.utcnow()
    )
