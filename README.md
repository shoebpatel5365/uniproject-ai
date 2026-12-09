# UniProject AI — University Project Management & AI Monitoring System

A production-quality, full-stack platform built for academic project lifecycle management, real-time collaboration, deterministic progress tracking, and grounded AI assistance.

---

## Key Capabilities

1. **Transactional Proposal Lifecycle**:
   - Students submit up to 3 active proposals.
   - Faculty supervisors review, request revisions, or approve.
   - Transactional approval automatically provisions the project, configures the group, designates the student as project leader, assigns the supervisor, logs audit events, and issues live notifications.
2. **Deterministic Project Health & Kanban Execution**:
   - Tasks with statuses (`TODO`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED`), priorities, and estimated vs. actual hours.
   - Milestones with automatically calculated progress based on underlying task deliverables.
   - Composite Health Score mathematically computed from task completion, milestone timeliness, weekly reports, and meeting attendance.
3. **Structured Weekly Reporting**:
   - Standardized submissions detailing completed work, current roadblocks, next week plans, and evidence.
   - Faculty review pipeline with approval and change request comments.
4. **Tenant Isolation & Role-Based Security**:
   - Strict separation between Student, Teacher, and Administrator domains.
   - Teachers only access their assigned proposals and supervised projects.
   - Students can only view projects in which they are enrolled.
5. **Real-Time Collaboration**:
   - Persistent WebSocket chat channels for project discussions.
   - Real-time notification dispatch on task assignments, proposal state transitions, and supervisor feedback.
6. **Grounded RAG Assistant**:
   - Context-aware project query engine searching only within the project's authorized documents and task states.
   - Graceful fallback when AI credentials are not provided.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Lucide React, Recharts.
- **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.0 (Async), Alembic, Pydantic v2, WebSockets.
- **Database**: PostgreSQL 16 with `pgvector` extension (with SQLite zero-install fallback).
- **Security**: Argon2 / Passlib bcrypt, HMAC-SHA256 JWT with refresh token rotation.
- **Containerization**: Docker Compose with multi-stage production builds.

---

## Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt
python -m app.utils.seed
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Visit the application at `http://localhost:5173`.
Backend Swagger documentation is available at `http://localhost:8000/docs`.

---

## Seed Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@uniproject.edu` | `AdminPass123!` |
| Teacher A | `teacher.smith@uniproject.edu` | `TeacherPass123!` |
| Teacher B | `teacher.jones@uniproject.edu` | `TeacherPass123!` |
| Student A (Leader) | `student.alice@uniproject.edu` | `StudentPass123!` |
| Student B (Member) | `student.bob@uniproject.edu` | `StudentPass123!` |
