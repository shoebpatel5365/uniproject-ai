# UniProject AI — Frontend Architecture Specification

## 1. Technical Stack & Foundation
- **Framework**: React 18 / 19 with TypeScript.
- **Build Tool**: Vite with fast HMR and optimized production bundling.
- **Styling**: Tailwind CSS with custom academic palette and modern dark/light card designs.
- **State Management**:
  - **Server State**: TanStack Query (`@tanstack/react-query`) for automated caching, refetching, background synchronization, and optimistic UI updates.
  - **Client State**: Zustand for session authentication state, theme preferences, and active project context.
- **Form Management**: React Hook Form with Zod schema validation.
- **Icons & Visuals**: Lucide React for consistent, crisp iconography.
- **Data Visualization**: Recharts for deterministic health breakdowns, milestone Gantt/progress charts, and submission cadence.

---

## 2. Route Hierarchy & Role Protection

```
/
├── /login                         (Public)
├── /register                      (Public)
│
├── /student                       (Role: STUDENT)
│   ├── /dashboard                 (Active project overview, quick tasks, deadlines)
│   ├── /proposals                 (List of created proposals, submission status)
│   ├── /proposals/new             (Step-by-step proposal submission form)
│   └── /invitations               (Pending team invitations)
│
├── /teacher                       (Role: TEACHER)
│   ├── /dashboard                 (Supervised projects health, pending approvals)
│   ├── /proposals                 (Review proposals awaiting teacher decision)
│   └── /projects                  (Supervised projects catalog)
│
├── /admin                         (Role: ADMIN)
│   ├── /dashboard                 (University analytics, user breakdown, workload)
│   ├── /users                     (User administration & role provisioning)
│   └── /departments               (Department & academic year management)
│
└── /projects/:projectId           (Authenticated Project Member / Supervisor)
    ├── /overview                  (Summary card, health gauge, quick stats)
    ├── /team                      (Roster, member invite modal, permissions)
    ├── /tasks                     (Kanban board + tabular view, CRUD modal)
    ├── /milestones                (Timeline, milestone creation, progress)
    ├── /updates                   (Weekly report submissions & supervisor reviews)
    ├── /documents                 (Categorized file explorer, drag & drop upload)
    ├── /chat                      (Real-time WebSocket chat room with typing indicator)
    ├── /meetings                  (Meeting schedule, notes, and action items)
    ├── /ai                        (RAG-powered conversational assistant & insights)
    └── /reports                   (Comprehensive printable/exportable status report)
```

---

## 3. Centralized API Service Architecture
Every network communication is centralized under `src/services/` using Axios with request/response interceptors:
- Injects `Authorization: Bearer <token>` on all outbound requests.
- Intercepts `401 Unauthorized` to trigger silent refresh via `/api/auth/refresh`.
- Standardizes error toasts and validation alerts.
- Never directly mutates state without TanStack Query invalidation.
