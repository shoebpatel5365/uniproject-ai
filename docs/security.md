# UniProject AI — Security & Compliance Architecture

## 1. Authentication & Session Security
- **Password Hashing**: Passlib with bcrypt algorithm with configurable work factor (default 12 rounds) or Argon2id. Passwords are never logged or stored plaintext.
- **JWT Architecture**:
  - `access_token`: Signed via HMAC-SHA256 (`HS256`), 30-minute expiration.
  - `refresh_token`: 7-day expiration, single-use rotation or revocable identifier.
  - Claims include: `sub` (User UUID), `role` (`ADMIN`, `TEACHER`, `STUDENT`), `exp`, `iat`.
- **Stateless Verification**: Every authenticated request decodes and verifies the signature, algorithm, and token expiration.

---

## 2. Authorization & Tenant Isolation
- **Defense in Depth**: Authorization checks are performed strictly on the backend in FastAPI dependency providers.
- **Teacher Isolation Rule**:
  - Teacher A CANNOT view or review projects or proposals assigned to Teacher B unless explicitly configured or possessing ADMIN privileges.
  - Verification: `project.teacher_id == current_user.id` or `current_user.role == "ADMIN"`.
- **Student Isolation Rule**:
  - Student A CANNOT access project tasks, documents, chat messages, meetings, or weekly reports of Project B unless Student A is an enrolled member of Project B.
  - Enforced at SQL query level: queries for project resources join `project_members` matching `user_id = current_user.id`.
- **Object Access Control**:
  - Document downloads strictly verify project membership before streaming binary chunks. Path traversal is impossible because files are stored under server-controlled UUID identifiers.

---

## 3. Input Validation & Data Protection
- **SQL Injection Prevention**: 100% parameterization via SQLAlchemy 2.0 ORM. Direct raw SQL execution with string formatting is strictly prohibited.
- **Cross-Site Scripting (XSS)**: Automatic JSX HTML escaping on the React frontend. HTML content injection is sanitized.
- **Cross-Origin Resource Sharing (CORS)**: Strict origin allowlist configured via FastAPI `CORSMiddleware`.
- **File Upload Security**:
  - MIME-type inspection against allowlist (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `text/plain`, `application/zip`, `image/png`, `image/jpeg`).
  - Strict file size limit (max 25MB per file).
  - Storage paths use non-user-controlled UUID filenames on disk.

---

## 4. Audit Logging & System Event Traceability
- Immutable `audit_logs` table records every critical action:
  - `USER_LOGIN` / `USER_LOGOUT`
  - `PROPOSAL_SUBMITTED` / `PROPOSAL_APPROVED` / `PROPOSAL_REJECTED`
  - `PROJECT_CREATED` / `MEMBER_ADDED` / `MEMBER_REMOVED`
  - `DOCUMENT_UPLOADED` / `DOCUMENT_DELETED`
  - `TASK_CREATED` / `TASK_STATUS_CHANGED`
  - `WEEKLY_REPORT_SUBMITTED` / `FEEDBACK_RECORDED`
- Log records capture `user_id`, `action`, `resource_type`, `resource_id`, `client_ip`, and contextual JSON metadata.
