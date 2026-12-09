# UniProject AI — Database Schema Specification

## 1. Relational Design Principles
- **Primary Keys**: UUID v4 for all entities to prevent enumeration attacks and simplify distributed operations.
- **Foreign Keys**: Enforced referential integrity with appropriate cascading rules (`ON DELETE CASCADE` for owned entities, `RESTRICT` for historical references).
- **Auditability**: All primary tables include `created_at` and `updated_at` timestamps with UTC timezone enforcement.
- **Multi-Tenancy & Project Isolation**: All project-scoped records contain an indexed `project_id` foreign key for constant-time authorization filtering.
- **pgvector Extension**: Integrated `VECTOR(1536)` (or configured embedding dimension) column in `document_chunks` and `document_embeddings` for cosine distance similarity queries.

---

## 2. Table Specifications

### 2.1 Identity & Academic Organization
1. **`roles`**:
   - `id`: UUID (PK)
   - `name`: VARCHAR(30) UNIQUE (`ADMIN`, `TEACHER`, `STUDENT`)
   - `description`: TEXT
2. **`departments`**:
   - `id`: UUID (PK)
   - `name`: VARCHAR(100) UNIQUE
   - `code`: VARCHAR(20) UNIQUE
   - `created_at`: TIMESTAMPTZ
3. **`academic_years`**:
   - `id`: UUID (PK)
   - `year_name`: VARCHAR(20) UNIQUE (e.g., "2025-2026")
   - `is_active`: BOOLEAN DEFAULT TRUE
   - `start_date`: DATE, `end_date`: DATE
4. **`users`**:
   - `id`: UUID (PK)
   - `email`: VARCHAR(255) UNIQUE NOT NULL
   - `password_hash`: VARCHAR(255) NOT NULL
   - `full_name`: VARCHAR(255) NOT NULL
   - `role_id`: UUID (FK -> roles.id)
   - `is_active`: BOOLEAN DEFAULT TRUE
   - `created_at`, `updated_at`: TIMESTAMPTZ
5. **`student_profiles`**:
   - `id`: UUID (PK)
   - `user_id`: UUID (FK -> users.id, UNIQUE)
   - `student_id_number`: VARCHAR(50) UNIQUE NOT NULL
   - `department_id`: UUID (FK -> departments.id)
   - `academic_year_id`: UUID (FK -> academic_years.id)
   - `enrollment_year`: INT
6. **`teacher_profiles`**:
   - `id`: UUID (PK)
   - `user_id`: UUID (FK -> users.id, UNIQUE)
   - `faculty_id_number`: VARCHAR(50) UNIQUE NOT NULL
   - `department_id`: UUID (FK -> departments.id)
   - `designation`: VARCHAR(100)
   - `max_supervision_capacity`: INT DEFAULT 10

### 2.2 Proposal Pipeline
7. **`project_proposals`**:
   - `id`: UUID (PK)
   - `student_id`: UUID (FK -> users.id)
   - `title`: VARCHAR(255) NOT NULL
   - `abstract`: TEXT NOT NULL
   - `problem_statement`: TEXT NOT NULL
   - `proposed_solution`: TEXT NOT NULL
   - `objectives`: JSONB NOT NULL
   - `technologies`: JSONB NOT NULL
   - `expected_outcome`: TEXT NOT NULL
   - `innovation`: TEXT
   - `estimated_duration`: VARCHAR(50)
   - `required_resources`: TEXT
   - `category`: VARCHAR(100)
   - `department_id`: UUID (FK -> departments.id)
   - `preferred_teacher_id`: UUID (FK -> users.id)
   - `alternative_teacher_id`: UUID (FK -> users.id, NULLABLE)
   - `status`: VARCHAR(30) NOT NULL (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `REVISION_REQUESTED`, `WITHDRAWN`)
   - `created_at`, `updated_at`: TIMESTAMPTZ
8. **`proposal_reviews`**:
   - `id`: UUID (PK)
   - `proposal_id`: UUID (FK -> project_proposals.id)
   - `reviewer_id`: UUID (FK -> users.id)
   - `decision`: VARCHAR(30) NOT NULL
   - `comments`: TEXT NOT NULL
   - `created_at`: TIMESTAMPTZ
9. **`proposal_history`**:
   - `id`: UUID (PK)
   - `proposal_id`: UUID (FK -> project_proposals.id)
   - `actor_id`: UUID (FK -> users.id)
   - `action`: VARCHAR(50) NOT NULL
   - `previous_status`: VARCHAR(30)
   - `new_status`: VARCHAR(30)
   - `created_at`: TIMESTAMPTZ

### 2.3 Project & Team Management
10. **`projects`**:
    - `id`: UUID (PK)
    - `proposal_id`: UUID (FK -> project_proposals.id, UNIQUE, NULLABLE)
    - `title`: VARCHAR(255) NOT NULL
    - `description`: TEXT NOT NULL
    - `department_id`: UUID (FK -> departments.id)
    - `academic_year_id`: UUID (FK -> academic_years.id)
    - `teacher_id`: UUID (FK -> users.id) -- Supervising teacher
    - `status`: VARCHAR(30) DEFAULT 'ACTIVE' (`PLANNING`, `ACTIVE`, `SUBMITTED`, `COMPLETED`, `ARCHIVED`)
    - `health_score`: FLOAT DEFAULT 100.0
    - `created_at`, `updated_at`: TIMESTAMPTZ
11. **`project_groups`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id, UNIQUE)
    - `name`: VARCHAR(150) NOT NULL
    - `leader_id`: UUID (FK -> users.id)
    - `created_at`: TIMESTAMPTZ
12. **`project_members`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `user_id`: UUID (FK -> users.id)
    - `role`: VARCHAR(30) NOT NULL (`LEADER`, `MEMBER`, `SUPERVISOR`)
    - `joined_at`: TIMESTAMPTZ
    - UNIQUE(project_id, user_id)
13. **`project_invitations`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `invited_by_id`: UUID (FK -> users.id)
    - `student_id`: UUID (FK -> users.id)
    - `status`: VARCHAR(30) DEFAULT 'PENDING' (`PENDING`, `ACCEPTED`, `REJECTED`, `EXPIRED`)
    - `created_at`: TIMESTAMPTZ

### 2.4 Milestones, Tasks & Progress
14. **`milestones`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `title`: VARCHAR(255) NOT NULL
    - `description`: TEXT
    - `planned_date`: DATE NOT NULL
    - `actual_completion_date`: DATE
    - `status`: VARCHAR(30) DEFAULT 'PENDING' (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `DELAYED`)
    - `progress`: FLOAT DEFAULT 0.0
    - `created_at`, `updated_at`: TIMESTAMPTZ
15. **`tasks`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `milestone_id`: UUID (FK -> milestones.id, NULLABLE)
    - `title`: VARCHAR(255) NOT NULL
    - `description`: TEXT
    - `creator_id`: UUID (FK -> users.id)
    - `assigned_user_id`: UUID (FK -> users.id, NULLABLE)
    - `priority`: VARCHAR(20) DEFAULT 'MEDIUM' (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
    - `status`: VARCHAR(20) DEFAULT 'TODO' (`TODO`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED`)
    - `start_date`: DATE
    - `due_date`: DATE
    - `completion_date`: DATE
    - `estimated_hours`: FLOAT DEFAULT 0.0
    - `actual_hours`: FLOAT DEFAULT 0.0
    - `created_at`, `updated_at`: TIMESTAMPTZ
16. **`task_comments`**:
    - `id`: UUID (PK)
    - `task_id`: UUID (FK -> tasks.id)
    - `user_id`: UUID (FK -> users.id)
    - `content`: TEXT NOT NULL
    - `created_at`: TIMESTAMPTZ
17. **`task_history`**:
    - `id`: UUID (PK)
    - `task_id`: UUID (FK -> tasks.id)
    - `user_id`: UUID (FK -> users.id)
    - `action`: VARCHAR(50) NOT NULL
    - `old_value`: JSONB
    - `new_value`: JSONB
    - `created_at`: TIMESTAMPTZ
18. **`weekly_updates`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `submitted_by_id`: UUID (FK -> users.id)
    - `week_number`: INT NOT NULL
    - `completed_work`: TEXT NOT NULL
    - `current_work`: TEXT NOT NULL
    - `problems`: TEXT
    - `blockers`: TEXT
    - `next_week_plan`: TEXT NOT NULL
    - `evidence`: TEXT
    - `notes`: TEXT
    - `status`: VARCHAR(30) DEFAULT 'SUBMITTED' (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `CHANGES_REQUESTED`)
    - `created_at`, `updated_at`: TIMESTAMPTZ
19. **`weekly_update_comments`**:
    - `id`: UUID (PK)
    - `weekly_update_id`: UUID (FK -> weekly_updates.id)
    - `user_id`: UUID (FK -> users.id)
    - `comment`: TEXT NOT NULL
    - `created_at`: TIMESTAMPTZ

### 2.5 Submissions & Documents
20. **`submissions`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `submitted_by_id`: UUID (FK -> users.id)
    - `title`: VARCHAR(255) NOT NULL
    - `description`: TEXT
    - `file_path`: VARCHAR(500)
    - `status`: VARCHAR(30) DEFAULT 'PENDING'
    - `created_at`: TIMESTAMPTZ
21. **`submission_feedback`**:
    - `id`: UUID (PK)
    - `submission_id`: UUID (FK -> submissions.id)
    - `teacher_id`: UUID (FK -> users.id)
    - `feedback_text`: TEXT NOT NULL
    - `grade`: VARCHAR(20)
    - `created_at`: TIMESTAMPTZ
22. **`documents`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `uploaded_by_id`: UUID (FK -> users.id)
    - `title`: VARCHAR(255) NOT NULL
    - `folder`: VARCHAR(50) NOT NULL (`Research`, `Requirements`, `Design`, `Dataset`, `Source Code`, `Reports`, `Presentations`, `Testing`, `Final Documentation`, `Other`)
    - `file_name`: VARCHAR(255) NOT NULL
    - `file_size`: BIGINT NOT NULL
    - `mime_type`: VARCHAR(100) NOT NULL
    - `storage_path`: VARCHAR(500) NOT NULL
    - `version`: INT DEFAULT 1
    - `is_latest`: BOOLEAN DEFAULT TRUE
    - `created_at`: TIMESTAMPTZ
23. **`document_versions`**:
    - `id`: UUID (PK)
    - `document_id`: UUID (FK -> documents.id)
    - `version_number`: INT NOT NULL
    - `storage_path`: VARCHAR(500) NOT NULL
    - `file_size`: BIGINT NOT NULL
    - `created_at`: TIMESTAMPTZ
24. **`document_comments`**:
    - `id`: UUID (PK)
    - `document_id`: UUID (FK -> documents.id)
    - `user_id`: UUID (FK -> users.id)
    - `comment`: TEXT NOT NULL
    - `created_at`: TIMESTAMPTZ

### 2.6 Real-Time Communication & Meetings
25. **`conversations`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id, NULLABLE)
    - `type`: VARCHAR(20) DEFAULT 'PROJECT' (`PROJECT`, `DIRECT`)
    - `title`: VARCHAR(255)
    - `created_at`: TIMESTAMPTZ
26. **`conversation_members`**:
    - `id`: UUID (PK)
    - `conversation_id`: UUID (FK -> conversations.id)
    - `user_id`: UUID (FK -> users.id)
    - UNIQUE(conversation_id, user_id)
27. **`messages`**:
    - `id`: UUID (PK)
    - `conversation_id`: UUID (FK -> conversations.id)
    - `sender_id`: UUID (FK -> users.id)
    - `content`: TEXT NOT NULL
    - `is_edited`: BOOLEAN DEFAULT FALSE
    - `created_at`: TIMESTAMPTZ
28. **`message_attachments`**:
    - `id`: UUID (PK)
    - `message_id`: UUID (FK -> messages.id)
    - `file_name`: VARCHAR(255) NOT NULL
    - `file_path`: VARCHAR(500) NOT NULL
    - `file_size`: BIGINT NOT NULL
29. **`notifications`**:
    - `id`: UUID (PK)
    - `user_id`: UUID (FK -> users.id)
    - `project_id`: UUID (FK -> projects.id, NULLABLE)
    - `title`: VARCHAR(255) NOT NULL
    - `message`: TEXT NOT NULL
    - `type`: VARCHAR(50) NOT NULL
    - `link`: VARCHAR(255)
    - `is_read`: BOOLEAN DEFAULT FALSE
    - `created_at`: TIMESTAMPTZ
30. **`meetings`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `organizer_id`: UUID (FK -> users.id)
    - `title`: VARCHAR(255) NOT NULL
    - `date`: DATE NOT NULL
    - `start_time`: VARCHAR(10) NOT NULL
    - `end_time`: VARCHAR(10) NOT NULL
    - `location`: VARCHAR(255)
    - `agenda`: TEXT
    - `status`: VARCHAR(20) DEFAULT 'SCHEDULED' (`SCHEDULED`, `COMPLETED`, `CANCELLED`)
    - `created_at`: TIMESTAMPTZ
31. **`meeting_participants`**:
    - `id`: UUID (PK)
    - `meeting_id`: UUID (FK -> meetings.id)
    - `user_id`: UUID (FK -> users.id)
    - `attended`: BOOLEAN DEFAULT FALSE
32. **`meeting_notes`**:
    - `id`: UUID (PK)
    - `meeting_id`: UUID (FK -> meetings.id)
    - `author_id`: UUID (FK -> users.id)
    - `notes`: TEXT NOT NULL
    - `created_at`: TIMESTAMPTZ
33. **`action_items`**:
    - `id`: UUID (PK)
    - `meeting_id`: UUID (FK -> meetings.id)
    - `assigned_to_id`: UUID (FK -> users.id)
    - `description`: TEXT NOT NULL
    - `is_completed`: BOOLEAN DEFAULT FALSE
    - `due_date`: DATE

### 2.7 AI, Analytics & Auditing
34. **`ai_insights`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `category`: VARCHAR(50) NOT NULL
    - `summary`: TEXT NOT NULL
    - `recommendations`: JSONB
    - `created_at`: TIMESTAMPTZ
35. **`ai_analyses`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `metrics_analyzed`: JSONB
    - `health_score`: FLOAT
    - `detected_risks`: JSONB
    - `created_at`: TIMESTAMPTZ
36. **`ai_chat_sessions`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `user_id`: UUID (FK -> users.id)
    - `title`: VARCHAR(255)
    - `created_at`: TIMESTAMPTZ
37. **`ai_chat_messages`**:
    - `id`: UUID (PK)
    - `session_id`: UUID (FK -> ai_chat_sessions.id)
    - `role`: VARCHAR(20) NOT NULL (`USER`, `ASSISTANT`, `SYSTEM`)
    - `content`: TEXT NOT NULL
    - `sources`: JSONB
    - `created_at`: TIMESTAMPTZ
38. **`project_events`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `actor_id`: UUID (FK -> users.id, NULLABLE)
    - `event_type`: VARCHAR(50) NOT NULL
    - `description`: TEXT NOT NULL
    - `metadata_json`: JSONB
    - `created_at`: TIMESTAMPTZ
39. **`project_risks`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id)
    - `title`: VARCHAR(255) NOT NULL
    - `severity`: VARCHAR(20) NOT NULL (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
    - `status`: VARCHAR(20) DEFAULT 'OPEN'
    - `mitigation_plan`: TEXT
    - `created_at`: TIMESTAMPTZ
40. **`github_integrations`**:
    - `id`: UUID (PK)
    - `project_id`: UUID (FK -> projects.id, UNIQUE)
    - `repo_name`: VARCHAR(255) NOT NULL
    - `repo_url`: VARCHAR(255) NOT NULL
    - `last_sync`: TIMESTAMPTZ
41. **`github_activity`**:
    - `id`: UUID (PK)
    - `integration_id`: UUID (FK -> github_integrations.id)
    - `event_type`: VARCHAR(50) NOT NULL
    - `author`: VARCHAR(100)
    - `payload`: JSONB
    - `timestamp`: TIMESTAMPTZ
42. **`audit_logs`**:
    - `id`: UUID (PK)
    - `user_id`: UUID (FK -> users.id, NULLABLE)
    - `action`: VARCHAR(100) NOT NULL
    - `resource_type`: VARCHAR(50) NOT NULL
    - `resource_id`: VARCHAR(100)
    - `ip_address`: VARCHAR(45)
    - `metadata_json`: JSONB
    - `created_at`: TIMESTAMPTZ
43. **`document_chunks`**:
    - `id`: UUID (PK)
    - `document_id`: UUID (FK -> documents.id)
    - `project_id`: UUID (FK -> projects.id)
    - `chunk_index`: INT NOT NULL
    - `content`: TEXT NOT NULL
    - `token_count`: INT
    - `created_at`: TIMESTAMPTZ
44. **`document_embeddings`**:
    - `id`: UUID (PK)
    - `chunk_id`: UUID (FK -> document_chunks.id, UNIQUE)
    - `project_id`: UUID (FK -> projects.id)
    - `embedding_vector`: JSONB / VECTOR(1536)
    - `created_at`: TIMESTAMPTZ
