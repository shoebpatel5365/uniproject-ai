# UniProject AI — System Architecture Specification

## 1. Executive Overview
UniProject AI is a production-grade, multi-tenant university project lifecycle management and AI-augmented monitoring platform. It bridges the academic oversight gap between students, faculty supervisors, and department administration through deterministic tracking, auditable workflows, real-time collaboration, and grounded AI synthesis.

---

## 2. High-Level System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        React + TypeScript Frontend                     │
│  (Tailwind CSS, Vite, TanStack Query, React Router, WebSocket Client)   │
└───────────────────▲────────────────────────────────▲───────────────────┘
                    │ HTTPS REST APIs                │ WSS (WebSockets)
                    ▼                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FastAPI Application Core                        │
│  ┌───────────────────────┐  ┌───────────────────────────────────────┐  │
│  │   API Routing Layer   │  │       WebSocket Manager (Rooms)       │  │
│  └───────────┬───────────┘  └──────────────────┬────────────────────┘  │
│              ▼                                 ▼                       │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                     Service / Domain Layer                       │  │
│  │  - Auth & RBAC Service        - Proposal & Approval Engine       │  │
│  │  - Project & Group Manager    - Task & Milestone Engine          │  │
│  │  - Weekly Report Reviewer     - Document & Version Manager       │  │
│  │  - Realtime Chat & Alerts     - Deterministic Health Engine      │  │
│  │  - AI & RAG Assistant Engine  - Audit Logging Engine             │  │
│  └──────────────────────────────┬───────────────────────────────────┘  │
│                                 ▼                                      │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Repository & Data Access                      │  │
│  │             SQLAlchemy 2.0 ORM + Alembic Migrations              │  │
│  └──────────────────────────────┬───────────────────────────────────┘  │
└─────────────────────────────────┼──────────────────────────────────────┘
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                             Storage Layer                              │
│   ┌───────────────────────────┐    ┌────────────────────────────────┐  │
│   │   PostgreSQL + pgvector   │    │ Secure File Storage (Local/S3) │  │
│   │  (Relational & Embeddings)│    │ (Chunked & Permission-Gated)   │  │
│   └───────────────────────────┘    └────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Subsystems

### 3.1 Authentication & Role-Based Access Control (RBAC)
- **Identity Types**: `ADMIN`, `TEACHER`, `STUDENT`.
- **Contextual Roles**: `PROJECT_LEADER`, `PROJECT_MEMBER`, `SUPERVISING_TEACHER`.
- **Token Model**: Short-lived JWT Access Tokens (30m) + Secure Refresh Tokens (7d).
- **Backend Enforcement**: FastAPI dependency injection (`get_current_user`, `require_role`, `verify_project_access`).

### 3.2 Proposal & Transactional Approval Pipeline
- Students submit up to 3 active proposals.
- Teachers review, request revisions, or approve.
- **Atomic Approval Transaction**: Updates proposal status, provisions `Project`, instantiates `ProjectGroup`, designates student as `PROJECT_LEADER`, binds supervising `Teacher`, emits audit log, creates project event, and queues persistent notification.

### 3.3 Project Lifecycle & Work Engine
- **Milestones & Tasks**: Kanban status flows (`TODO`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED`) with priority levels and time tracking.
- **Weekly Progress Reports**: Structured submissions by leaders (`completed_work`, `current_work`, `problems`, `blockers`, `next_week_plan`, `evidence`) with formal supervisor review actions.
- **Document Management**: Multi-folder hierarchy (`Research`, `Requirements`, `Design`, `Dataset`, `Source Code`, `Reports`, `Presentations`, `Testing`, `Final Documentation`), SHA-256 integrity hashing, metadata, file size and MIME-type gating.

### 3.4 Real-Time Systems & WebSocket Communication
- **Project Chat Rooms**: `/ws/projects/{project_id}` for team collaboration and supervisor advisory.
- **Live Notifications**: `/ws/notifications` delivering persistent notification payloads directly to active clients without browser refreshes.
- **Typing & Presence**: In-memory connection manager broadcasting active participants and typing status.

### 3.5 Grounded AI & RAG Subsystem
- **Deterministic Analytics First**: Transparent project health scores based on task completion ratio, milestone on-time rate, weekly report cadence, and meeting attendance.
- **Document Chunking & Vector Search**: Uploaded documents are parsed, chunked, embedded via compatible embedding models, and stored in pgvector with strict `project_id` tenant isolation.
- **Contextual Assistant**: Role-gated project query engine providing grounded summaries and blockers detection with zero hallucination. Gracefully reports AI unavailability if credentials are not configured.

---

## 4. Repository & Monorepo Organization
```
uniproject-ai/
├── backend/
│   ├── app/
│   │   ├── api/             # REST API routers (auth, projects, proposals, tasks, etc.)
│   │   ├── core/            # Config, security, database session, exceptions
│   │   ├── models/          # Normalized SQLAlchemy 2.0 ORM models
│   │   ├── schemas/         # Pydantic v2 request/response schemas
│   │   ├── services/        # Domain business logic & transactions
│   │   ├── repositories/    # Database query abstraction
│   │   ├── ai/              # RAG, embeddings, pgvector search, health analytics
│   │   ├── websocket/       # Real-time connection & room manager
│   │   └── main.py          # FastAPI application entrypoint & middleware
│   ├── migrations/          # Alembic migration scripts
│   ├── tests/               # Pytest suite (unit, integration, isolation)
│   └── requirements.txt     # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── api/             # Centralized Axios client & interceptors
│   │   ├── components/      # UI primitives & design system
│   │   ├── layouts/         # Role-specific layouts (Student, Teacher, Admin)
│   │   ├── pages/           # Route views & dashboards
│   │   ├── services/        # Service modules matching backend domains
│   │   ├── stores/          # Zustand auth and UI stores
│   │   ├── types/           # Strict TypeScript interfaces matching schemas
│   │   └── main.tsx         # React root & TanStack Query client
│   ├── package.json
│   └── vite.config.ts
├── docs/                    # Full implementation specifications
└── docker-compose.yml       # Production/local multi-container deployment
```
