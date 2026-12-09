# UniProject AI — REST & Realtime API Specification

## 1. Authentication & Protocols
- **Base URI**: `http://localhost:8000/api`
- **WebSocket Base**: `ws://localhost:8000/ws`
- **Security Scheme**: HTTP Bearer Header with JWT token (`Authorization: Bearer <token>`)
- **Error Standard**: RFC-7807 compliant error bodies with custom `error` code and user-friendly `message`.

```json
{
  "error": "FORBIDDEN",
  "message": "You do not have permission to access this project.",
  "status_code": 403
}
```

---

## 2. API Endpoints

### 2.1 Authentication Module (`/api/auth`)
| Method | Path | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | None | Student/Teacher/Admin registration with profile creation |
| `POST` | `/api/auth/login` | None | Returns `access_token` and `refresh_token` |
| `POST` | `/api/auth/refresh` | None | Exchanges valid refresh token for a new access token |
| `GET` | `/api/auth/me` | Bearer | Returns the authenticated user's profile and active roles |
| `POST` | `/api/auth/change-password` | Bearer | Updates password with previous hash validation |

### 2.2 System Administration (`/api/admin`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/admin/stats` | ADMIN | Aggregated system metrics (students, teachers, projects, health) |
| `GET` | `/api/admin/users` | ADMIN | Paginated user management with role filtering |
| `POST` | `/api/admin/users` | ADMIN | Direct user provisioning |
| `GET` | `/api/admin/departments` | ALL | Active departments lookup |
| `POST` | `/api/admin/departments` | ADMIN | Create department |
| `GET` | `/api/admin/academic-years` | ALL | Active academic years lookup |
| `GET` | `/api/admin/audit-logs` | ADMIN | System-wide immutable audit trail |

### 2.3 Project Proposals (`/api/proposals`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/proposals` | Authenticated | List proposals (students see own; teachers see assigned/department) |
| `POST` | `/api/proposals` | STUDENT | Create new draft proposal (max 3 active) |
| `GET` | `/api/proposals/{id}` | Access-checked | Proposal details, reviews, and transition history |
| `PUT` | `/api/proposals/{id}` | STUDENT | Update draft/revision proposal |
| `POST` | `/api/proposals/{id}/submit` | STUDENT | Transition from `DRAFT` to `SUBMITTED` |
| `POST` | `/api/proposals/{id}/review` | TEACHER | Teacher review: `APPROVED`, `REJECTED`, `REVISION_REQUESTED` (Transactional execution) |

### 2.4 Projects & Teams (`/api/projects`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/projects` | Authenticated | List enrolled/supervised projects |
| `GET` | `/api/projects/{id}` | Project Member / Admin | Full project metadata, leader, teacher, metrics |
| `GET` | `/api/projects/{id}/team` | Project Member | Team roster and member roles |
| `POST` | `/api/projects/{id}/invitations` | PROJECT_LEADER / TEACHER | Invite student to project |
| `GET` | `/api/invitations` | STUDENT | Retrieve pending invitations for current student |
| `POST` | `/api/invitations/{id}/accept` | STUDENT | Accept invitation and join group |
| `POST` | `/api/invitations/{id}/reject` | STUDENT | Decline team invitation |
| `GET` | `/api/projects/{id}/health` | Project Member | Deterministic score breakdown |

### 2.5 Tasks & Milestones (`/api/projects/{id}/tasks`, `/milestones`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/projects/{id}/milestones` | Project Member | List milestones with calculated progress |
| `POST` | `/api/projects/{id}/milestones` | LEADER / TEACHER | Create milestone |
| `PUT` | `/api/milestones/{milestone_id}` | LEADER / TEACHER | Update milestone status/dates |
| `GET` | `/api/projects/{id}/tasks` | Project Member | Filterable tasks (by status, priority, assignee) |
| `POST` | `/api/projects/{id}/tasks` | LEADER / TEACHER / ASSIGNED | Create new task |
| `PUT` | `/api/tasks/{task_id}` | Member | Update task status, priority, hours |
| `POST` | `/api/tasks/{task_id}/comments` | Member | Add discussion comment to task |

### 2.6 Weekly Reports & Feedback (`/api/projects/{id}/weekly-reports`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/projects/{id}/weekly-reports`| Project Member | List submitted weekly reports |
| `POST` | `/api/projects/{id}/weekly-reports`| LEADER | Submit weekly progress report |
| `GET` | `/api/weekly-reports/{report_id}` | Project Member | Detailed report view |
| `POST` | `/api/weekly-reports/{report_id}/review` | TEACHER | Approve or request changes with comments |

### 2.7 Documents & File Storage (`/api/projects/{id}/documents`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/projects/{id}/documents` | Project Member | Categorized files by folder |
| `POST` | `/api/projects/{id}/documents` | Project Member | Multipart file upload (validated mime, triggers background RAG index) |
| `GET` | `/api/documents/{doc_id}/download`| Project Member | Authorized binary download stream |
| `DELETE` | `/api/documents/{doc_id}` | LEADER / TEACHER | Safe deletion |

### 2.8 Real-Time Chat & Meetings
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/projects/{id}/conversations`| Project Member | Active conversation threads |
| `GET` | `/api/conversations/{conv_id}/messages`| Member | Paginated message history |
| `POST` | `/api/conversations/{conv_id}/messages`| Member | Send message with optional attachment |
| `GET` | `/api/projects/{id}/meetings` | Project Member | Scheduled project meetings |
| `POST` | `/api/projects/{id}/meetings` | TEACHER / LEADER | Schedule new meeting with agenda |
| `PUT` | `/api/meetings/{meeting_id}` | Organizer | Update notes, action items, status |

### 2.9 Persistent Notifications (`/api/notifications`)
| Method | Path | Role | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | List persistent user notifications |
| `PUT` | `/api/notifications/{id}/read` | Owner | Mark notification as read |
| `PUT` | `/api/notifications/read-all` | Owner | Mark all notifications read |

### 2.10 AI & RAG Engine (`/api/projects/{id}/ai`)
| Method | Path | Role | Description |
|---|---|---|---|
| `POST` | `/api/projects/{id}/ai/chat` | Project Member | Grounded RAG query against project docs & tasks |
| `GET` | `/api/projects/{id}/ai/insights`| Project Member | Synthesized risk and progress advisory |
| `POST` | `/api/projects/{id}/ai/analyze`| TEACHER / ADMIN | Trigger comprehensive project health analysis |

### 2.11 Real-Time WebSocket Protocols
- `ws://host:port/ws/projects/{project_id}?token={jwt}`:
  - Events: `new_message`, `user_typing`, `task_updated`, `member_presence`.
- `ws://host:port/ws/notifications?token={jwt}`:
  - Events: `notification_received`, `proposal_state_changed`.
