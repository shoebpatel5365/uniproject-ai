-- ====================================================================
-- UniProject AI — Full Production Database Schema & Seed Data
-- Target Engine: PostgreSQL 15+ / Supabase
-- Generated At: 2026-10-09 18:20:47
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- --------------------------------------------------------------------
-- 1. DDL: TABLE DEFINITIONS
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS academic_years (
	id VARCHAR(36) NOT NULL, 
	year_name VARCHAR(20) NOT NULL, 
	is_active BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (year_name)
);

CREATE TABLE IF NOT EXISTS departments (
	id VARCHAR(36) NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	code VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS roles (
	id VARCHAR(36) NOT NULL, 
	name VARCHAR(30) NOT NULL, 
	description TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS users (
	id VARCHAR(36) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	full_name VARCHAR(255) NOT NULL, 
	role_id VARCHAR(36) NOT NULL, 
	is_active BOOLEAN, 
	avatar_url VARCHAR(500), 
	phone VARCHAR(30), 
	bio TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(role_id) REFERENCES roles (id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36), 
	action VARCHAR(100) NOT NULL, 
	resource_type VARCHAR(50) NOT NULL, 
	resource_id VARCHAR(100), 
	ip_address VARCHAR(45), 
	metadata_json JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS project_proposals (
	id VARCHAR(36) NOT NULL, 
	student_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	abstract TEXT NOT NULL, 
	problem_statement TEXT NOT NULL, 
	proposed_solution TEXT NOT NULL, 
	objectives JSON NOT NULL, 
	technologies JSON NOT NULL, 
	expected_outcome TEXT NOT NULL, 
	innovation TEXT, 
	estimated_duration VARCHAR(50), 
	required_resources TEXT, 
	category VARCHAR(100), 
	department_id VARCHAR(36), 
	preferred_teacher_id VARCHAR(36), 
	alternative_teacher_id VARCHAR(36), 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(student_id) REFERENCES users (id), 
	FOREIGN KEY(department_id) REFERENCES departments (id), 
	FOREIGN KEY(preferred_teacher_id) REFERENCES users (id), 
	FOREIGN KEY(alternative_teacher_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS student_profiles (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	student_id_number VARCHAR(50) NOT NULL, 
	department_id VARCHAR(36), 
	academic_year_id VARCHAR(36), 
	enrollment_year INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	UNIQUE (student_id_number), 
	FOREIGN KEY(department_id) REFERENCES departments (id), 
	FOREIGN KEY(academic_year_id) REFERENCES academic_years (id)
);

CREATE TABLE IF NOT EXISTS teacher_profiles (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	faculty_id_number VARCHAR(50) NOT NULL, 
	department_id VARCHAR(36), 
	designation VARCHAR(100), 
	max_supervision_capacity INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	UNIQUE (faculty_id_number), 
	FOREIGN KEY(department_id) REFERENCES departments (id)
);

CREATE TABLE IF NOT EXISTS projects (
	id VARCHAR(36) NOT NULL, 
	proposal_id VARCHAR(36), 
	title VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	department_id VARCHAR(36), 
	academic_year_id VARCHAR(36), 
	teacher_id VARCHAR(36) NOT NULL, 
	status VARCHAR(30), 
	health_score FLOAT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (proposal_id), 
	FOREIGN KEY(proposal_id) REFERENCES project_proposals (id), 
	FOREIGN KEY(department_id) REFERENCES departments (id), 
	FOREIGN KEY(academic_year_id) REFERENCES academic_years (id), 
	FOREIGN KEY(teacher_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS proposal_history (
	id VARCHAR(36) NOT NULL, 
	proposal_id VARCHAR(36) NOT NULL, 
	actor_id VARCHAR(36) NOT NULL, 
	action VARCHAR(50) NOT NULL, 
	previous_status VARCHAR(30), 
	new_status VARCHAR(30) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(proposal_id) REFERENCES project_proposals (id) ON DELETE CASCADE, 
	FOREIGN KEY(actor_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS proposal_reviews (
	id VARCHAR(36) NOT NULL, 
	proposal_id VARCHAR(36) NOT NULL, 
	reviewer_id VARCHAR(36) NOT NULL, 
	decision VARCHAR(30) NOT NULL, 
	comments TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(proposal_id) REFERENCES project_proposals (id) ON DELETE CASCADE, 
	FOREIGN KEY(reviewer_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS ai_analyses (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	metrics_analyzed JSON NOT NULL, 
	health_score FLOAT NOT NULL, 
	detected_risks JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_chat_sessions (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS ai_insights (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	summary TEXT NOT NULL, 
	recommendations JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversations (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36), 
	type VARCHAR(20), 
	title VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS documents (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	uploaded_by_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	folder VARCHAR(50) NOT NULL, 
	file_name VARCHAR(255) NOT NULL, 
	file_size BIGINT NOT NULL, 
	mime_type VARCHAR(100) NOT NULL, 
	storage_path VARCHAR(500), 
	storage_url VARCHAR(1000), 
	version INTEGER, 
	is_latest BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(uploaded_by_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS github_integrations (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	repo_name VARCHAR(255) NOT NULL, 
	repo_url VARCHAR(255) NOT NULL, 
	last_sync TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (project_id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meetings (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	organizer_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	date DATE NOT NULL, 
	start_time VARCHAR(10) NOT NULL, 
	end_time VARCHAR(10) NOT NULL, 
	location VARCHAR(255), 
	agenda TEXT, 
	status VARCHAR(20), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(organizer_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS milestones (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	planned_date DATE NOT NULL, 
	actual_completion_date DATE, 
	status VARCHAR(30), 
	progress FLOAT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36), 
	title VARCHAR(255) NOT NULL, 
	message TEXT NOT NULL, 
	type VARCHAR(50) NOT NULL, 
	link VARCHAR(255), 
	is_read BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS project_events (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	actor_id VARCHAR(36), 
	event_type VARCHAR(50) NOT NULL, 
	description TEXT NOT NULL, 
	metadata_json JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(actor_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS project_groups (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	leader_id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (project_id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(leader_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS project_invitations (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	invited_by_id VARCHAR(36) NOT NULL, 
	student_id VARCHAR(36) NOT NULL, 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(invited_by_id) REFERENCES users (id), 
	FOREIGN KEY(student_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS project_members (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	role VARCHAR(30) NOT NULL, 
	joined_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_project_user_member UNIQUE (project_id, user_id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS project_risks (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	severity VARCHAR(20) NOT NULL, 
	status VARCHAR(20), 
	mitigation_plan TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS submissions (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	submitted_by_id VARCHAR(36) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	file_path VARCHAR(500), 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(submitted_by_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS weekly_updates (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	submitted_by_id VARCHAR(36) NOT NULL, 
	week_number INTEGER NOT NULL, 
	completed_work TEXT NOT NULL, 
	current_work TEXT NOT NULL, 
	problems TEXT, 
	blockers TEXT, 
	next_week_plan TEXT NOT NULL, 
	evidence TEXT, 
	notes TEXT, 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(submitted_by_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS action_items (
	id VARCHAR(36) NOT NULL, 
	meeting_id VARCHAR(36) NOT NULL, 
	assigned_to_id VARCHAR(36), 
	description TEXT NOT NULL, 
	is_completed BOOLEAN, 
	due_date DATE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(meeting_id) REFERENCES meetings (id) ON DELETE CASCADE, 
	FOREIGN KEY(assigned_to_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS ai_chat_messages (
	id VARCHAR(36) NOT NULL, 
	session_id VARCHAR(36) NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	content TEXT NOT NULL, 
	sources JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(session_id) REFERENCES ai_chat_sessions (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversation_members (
	id VARCHAR(36) NOT NULL, 
	conversation_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	joined_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_conv_user_member UNIQUE (conversation_id, user_id), 
	FOREIGN KEY(conversation_id) REFERENCES conversations (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS document_chunks (
	id VARCHAR(36) NOT NULL, 
	document_id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	chunk_index INTEGER NOT NULL, 
	content TEXT NOT NULL, 
	token_count INTEGER, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(document_id) REFERENCES documents (id) ON DELETE CASCADE, 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS document_comments (
	id VARCHAR(36) NOT NULL, 
	document_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	comment TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(document_id) REFERENCES documents (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_versions (
	id VARCHAR(36) NOT NULL, 
	document_id VARCHAR(36) NOT NULL, 
	version_number INTEGER NOT NULL, 
	storage_path VARCHAR(500) NOT NULL, 
	file_size BIGINT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(document_id) REFERENCES documents (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS github_activity (
	id VARCHAR(36) NOT NULL, 
	integration_id VARCHAR(36) NOT NULL, 
	event_type VARCHAR(50) NOT NULL, 
	author VARCHAR(100) NOT NULL, 
	payload JSON NOT NULL, 
	timestamp TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(integration_id) REFERENCES github_integrations (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meeting_notes (
	id VARCHAR(36) NOT NULL, 
	meeting_id VARCHAR(36) NOT NULL, 
	author_id VARCHAR(36) NOT NULL, 
	notes TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(meeting_id) REFERENCES meetings (id) ON DELETE CASCADE, 
	FOREIGN KEY(author_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS meeting_participants (
	id VARCHAR(36) NOT NULL, 
	meeting_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	attended BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(meeting_id) REFERENCES meetings (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
	id VARCHAR(36) NOT NULL, 
	conversation_id VARCHAR(36) NOT NULL, 
	sender_id VARCHAR(36) NOT NULL, 
	content TEXT NOT NULL, 
	is_edited BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(conversation_id) REFERENCES conversations (id) ON DELETE CASCADE, 
	FOREIGN KEY(sender_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS submission_feedback (
	id VARCHAR(36) NOT NULL, 
	submission_id VARCHAR(36) NOT NULL, 
	teacher_id VARCHAR(36) NOT NULL, 
	feedback_text TEXT NOT NULL, 
	grade VARCHAR(20), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(submission_id) REFERENCES submissions (id) ON DELETE CASCADE, 
	FOREIGN KEY(teacher_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS tasks (
	id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	milestone_id VARCHAR(36), 
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	creator_id VARCHAR(36) NOT NULL, 
	assigned_user_id VARCHAR(36), 
	priority VARCHAR(20), 
	status VARCHAR(20), 
	start_date DATE, 
	due_date DATE, 
	completion_date DATE, 
	estimated_hours FLOAT, 
	actual_hours FLOAT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE, 
	FOREIGN KEY(milestone_id) REFERENCES milestones (id) ON DELETE SET NULL, 
	FOREIGN KEY(creator_id) REFERENCES users (id), 
	FOREIGN KEY(assigned_user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS weekly_update_comments (
	id VARCHAR(36) NOT NULL, 
	weekly_update_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	comment TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(weekly_update_id) REFERENCES weekly_updates (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_embeddings (
	id VARCHAR(36) NOT NULL, 
	chunk_id VARCHAR(36) NOT NULL, 
	project_id VARCHAR(36) NOT NULL, 
	embedding_vector JSON NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (chunk_id), 
	FOREIGN KEY(chunk_id) REFERENCES document_chunks (id) ON DELETE CASCADE, 
	FOREIGN KEY(project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS message_attachments (
	id VARCHAR(36) NOT NULL, 
	message_id VARCHAR(36) NOT NULL, 
	file_name VARCHAR(255) NOT NULL, 
	file_path VARCHAR(500) NOT NULL, 
	file_size BIGINT NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(message_id) REFERENCES messages (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS task_comments (
	id VARCHAR(36) NOT NULL, 
	task_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	content TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS task_history (
	id VARCHAR(36) NOT NULL, 
	task_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	action VARCHAR(50) NOT NULL, 
	old_value JSON, 
	new_value JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

-- --------------------------------------------------------------------
-- 2. DML: SEED DATA (36 Users, 5 Projects, 10 Proposals, Tasks, Chat)
-- --------------------------------------------------------------------

-- Table: academic_years (2 rows)
INSERT INTO "academic_years" ("id", "year_name", "is_active", "created_at") VALUES ('01aec152-7240-40e8-8338-fb9d9a2c4646', '2025-2026', TRUE, '2026-10-09T05:47:42.057531') ON CONFLICT DO NOTHING;
INSERT INTO "academic_years" ("id", "year_name", "is_active", "created_at") VALUES ('1ddec5d7-7bc7-40e2-b968-ef79d23979b3', '2024-2025', FALSE, '2026-10-09T05:47:42.057551') ON CONFLICT DO NOTHING;

-- Table: departments (4 rows)
INSERT INTO "departments" ("id", "name", "code", "created_at") VALUES ('e769dc65-83d3-460a-82df-7404d432abc3', 'Computer Science & Engineering', 'CSE', '2026-10-09T05:47:42.201992') ON CONFLICT DO NOTHING;
INSERT INTO "departments" ("id", "name", "code", "created_at") VALUES ('b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', 'Artificial Intelligence & Data Science', 'AIDS', '2026-10-09T05:47:42.202003') ON CONFLICT DO NOTHING;
INSERT INTO "departments" ("id", "name", "code", "created_at") VALUES ('df3d92c3-fde8-4b97-850e-1cbce1104f8c', 'Software Engineering', 'SE', '2026-10-09T05:47:42.202009') ON CONFLICT DO NOTHING;
INSERT INTO "departments" ("id", "name", "code", "created_at") VALUES ('0dc229f8-c327-42b3-b69a-b8151b233517', 'Information Security & Cyber Defense', 'ISCD', '2026-10-09T05:47:42.202015') ON CONFLICT DO NOTHING;

-- Table: roles (3 rows)
INSERT INTO "roles" ("id", "name", "description") VALUES ('59fdf7bb-6f91-4d28-b4c8-e7ac91283086', 'ADMIN', 'System Administrator') ON CONFLICT DO NOTHING;
INSERT INTO "roles" ("id", "name", "description") VALUES ('93c04778-2761-41a5-88fd-eff6b4af2a12', 'TEACHER', 'Academic Faculty & Supervisor') ON CONFLICT DO NOTHING;
INSERT INTO "roles" ("id", "name", "description") VALUES ('2089f410-55b4-4fbd-b290-99e018ac3e7c', 'STUDENT', 'Enrolled Student') ON CONFLICT DO NOTHING;

-- Table: users (36 rows)
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('c99f977f-fc91-44e9-8e39-27d69c2946ee', 'admin@uniproject.edu', '$2b$12$kRmMFJfEtEy2z8RWO6WKN.C/RoHi3UlKa7cINmFuAlI6hsFLOjjdG', 'Dr. Eleanor Vance (Dean)', '59fdf7bb-6f91-4d28-b4c8-e7ac91283086', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:43.009497', '2026-10-09T05:47:43.009503') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('ca311501-4960-41b9-a2ef-6dbee546e996', 'teacher.smith@uniproject.edu', '$2b$12$EFPpeSIr2qjh12pMHJ2ghesTSSn6TYfggCkVYRAqxyl1MHRyVqLd.', 'Dr. Alan Smith', '93c04778-2761-41a5-88fd-eff6b4af2a12', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:43.009509', '2026-10-09T05:47:43.009511') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('7f37828c-360d-4330-a6bf-9884e33c8ed6', 'teacher.jones@uniproject.edu', '$2b$12$UG8sWw6HBuBkZnIbhHo1.eQ4PHh7OSF0Cvt9ua9exYQ5BaQQJxU3O', 'Dr. Brenda Jones', '93c04778-2761-41a5-88fd-eff6b4af2a12', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:43.481103', '2026-10-09T05:47:43.481109') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('e8926dcf-a163-4073-b335-9f555d60f8ab', 'teacher.garcia@uniproject.edu', '$2b$12$BWGD.KlP6bPMrW7OXTaxQ.im/PlxebKAz9pfKRHypx8hqymfIOQtC', 'Dr. Carlos Garcia', '93c04778-2761-41a5-88fd-eff6b4af2a12', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:44.096901', '2026-10-09T05:47:44.096906') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'teacher.miller@uniproject.edu', '$2b$12$oTWd4IuOkT6Jl.HdfRnk/.EmtM.56S.nITkPRi5u76m62ohoLHdB6', 'Dr. Diane Miller', '93c04778-2761-41a5-88fd-eff6b4af2a12', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:44.631576', '2026-10-09T05:47:44.631585') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'teacher.zhao@uniproject.edu', '$2b$12$bzt3W4LBYrBxaB5Y7wq8k.RlfUVt74kfGFV.rRckiMBZCy9Bft7Y6', 'Dr. Eric Zhao', '93c04778-2761-41a5-88fd-eff6b4af2a12', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:45.164319', '2026-10-09T05:47:45.164325') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'student.alice@uniproject.edu', '$2b$12$LhZ.wR1rVyEGHo1JuoqeP.lTpOsoLWWyIQZTz5EbkTPXHYsbDTkXS', 'Bob Jackson (1)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:45.633648', '2026-10-09T05:47:45.633655') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('494ef6fd-1d66-4c00-bbfd-1031451c3467', 'student.bob@uniproject.edu', '$2b$12$1uPtbZ2YQ4r5FkF/F/ytsu1q79/pz6Fo0hKgcyUYbn1l9th1XCkTe', 'Charlie Martin (2)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:46.112015', '2026-10-09T05:47:46.112021') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'student.david.3@uniproject.edu', '$2b$12$WzgfDDYzVTNe6DWp91lMee.zUeVXaCncO3ZDvQ4q/XgJz2Z6tOpYC', 'David Robinson (3)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:46.661294', '2026-10-09T05:47:46.661300') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'student.emma.4@uniproject.edu', '$2b$12$J0Rme5US8GKo.vcIx8Xbtetp0i1jNskkcLAZ7gouwH4lqkkrVrBQ.', 'Emma Thomas (4)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:47.129281', '2026-10-09T05:47:47.129286') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'student.frank.5@uniproject.edu', '$2b$12$/6E3b5dsNLOm6KelB.NHyOg19ABNJoELBHAKyZMhhYoWAqfef5dwe', 'Frank Harris (5)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:47.676551', '2026-10-09T05:47:47.676558') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'student.grace.6@uniproject.edu', '$2b$12$DsIE78rb0Jkpk8WDZke7OOcglbFwfgmTLnjYt.A57DQutK1Dn.6F.', 'Grace Lewis (6)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:48.260467', '2026-10-09T05:47:48.260473') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('a276eb95-24c3-470b-a129-67f0d1a5dd87', 'student.henry.7@uniproject.edu', '$2b$12$FmJuRGNBvnzTJaJ2CO2VFOoOHNzKhqzxFox5fQ./If70d7R0bx1Ca', 'Henry Anderson (7)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:48.761346', '2026-10-09T05:47:48.761354') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'student.isabella.8@uniproject.edu', '$2b$12$YFGDUxo8YugRomfXqa6d8uZ3dh3sqtbNrb9MEyqbelwjONsLP9JGq', 'Isabella White (8)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:49.287403', '2026-10-09T05:47:49.287408') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('62b400b6-b166-4360-a74d-f5e1d2f118e7', 'student.jack.9@uniproject.edu', '$2b$12$iSxB5BisxhMpYT3fMf4f1OMUb1I8YwGQCM0RO1zDdBKPQVuhsXMb2', 'Jack Clark (9)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:49.762588', '2026-10-09T05:47:49.762595') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('aca9f182-0529-4cdd-9685-c7aa216e22a6', 'student.alice.10@uniproject.edu', '$2b$12$7qHhXHfza3bZeffPhy7Zt.0MtbEtbuJGIKLDALzlEFxDUsZqPFn2m', 'Alice Taylor (10)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:50.246404', '2026-10-09T05:47:50.246411') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('29d7b19b-50ea-405d-97b0-1b087fd7d7d5', 'student.bob.11@uniproject.edu', '$2b$12$llzC80Mr0wKD8J734bDXh.dHV5P3LFDULHaryIJ8QbNdVwVuYWZ9e', 'Bob Jackson (11)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:50.738379', '2026-10-09T05:47:50.738385') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('09b17ee9-ae74-4cb9-9de9-4e9d819425b9', 'student.charlie.12@uniproject.edu', '$2b$12$2wwHU/1RaC5jgXx7Pre0rOvx39C2ibfFh6Xt7iAsaYfT8zGmXkhaa', 'Charlie Martin (12)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:51.257705', '2026-10-09T05:47:51.257715') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('c4fc3185-0905-4e82-9da2-422461072bf4', 'student.david.13@uniproject.edu', '$2b$12$APXuYep8jKVTiJexf5xsvOElQOvnpC72rs40SZ2Ve99kES7RvqQBi', 'David Robinson (13)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:51.866807', '2026-10-09T05:47:51.866813') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('5273870e-2c7e-4ead-b76c-257e28c978b8', 'student.emma.14@uniproject.edu', '$2b$12$J852UZqkU7AV.gabcHUF6e4S0hSnv9JbgPGNRRSeLYMSxbabt.v56', 'Emma Thomas (14)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:52.410589', '2026-10-09T05:47:52.410597') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('914d0179-d793-47c2-8d5a-334d2fd5fb31', 'student.frank.15@uniproject.edu', '$2b$12$9fz5UKSuMmY8RYwoUyHcCuJgFUNchjB3IcZy6JfSXJQA/8BcWNYpS', 'Frank Harris (15)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:52.892882', '2026-10-09T05:47:52.892887') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('3513a3fc-d16f-4c66-9465-9ccd287ee61d', 'student.grace.16@uniproject.edu', '$2b$12$.VkqtHoKGEYQ9PjiNAudeO.0.TP4x2z8eJ.06CJyh6uPFE3qc60sW', 'Grace Lewis (16)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:53.365313', '2026-10-09T05:47:53.365320') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('79a7c92c-bdd5-4b54-b6ef-9aa6dabe05a4', 'student.henry.17@uniproject.edu', '$2b$12$vthDvLxBqYeklUdqOFAcnuRDQuhENwjqUIkhfZ8dEr.6Y7J6HvXse', 'Henry Anderson (17)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:53.832146', '2026-10-09T05:47:53.832154') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('0e253d3c-fc12-4877-96e5-b8838bb627aa', 'student.isabella.18@uniproject.edu', '$2b$12$pG9rxmYBE2tzC41tekCQfeoASQh7DMNcWFTFF3rjBTN/LknQDsP9i', 'Isabella White (18)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:54.410609', '2026-10-09T05:47:54.410615') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('0e76fef1-81ae-4844-b551-1158e30ccbaa', 'student.jack.19@uniproject.edu', '$2b$12$KRbCHxYbQD37.VnZOpIQ2e1m01p5CQo03J7wLAzvosnYK28MnNSBK', 'Jack Clark (19)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:54.884881', '2026-10-09T05:47:54.884886') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('aeb35ce6-5006-40ed-b0a2-24cd855236be', 'student.alice.20@uniproject.edu', '$2b$12$C8sNj6cTqXBggQvrhtfeGuI2wD5MBVLoEGyHCPsFMzXwH5SzE64PS', 'Alice Taylor (20)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:55.362065', '2026-10-09T05:47:55.362071') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('f1dfc135-7d2f-4251-8dd3-dcfba8ae8b92', 'student.bob.21@uniproject.edu', '$2b$12$M7.Ok/BPUq7BPt9y5FS1XuCQc2bo3Kku4t0lWeD8ZKkSNJHCJSZSm', 'Bob Jackson (21)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:55.834738', '2026-10-09T05:47:55.834743') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('facc1518-8088-4da0-948d-b848f391cdd3', 'student.charlie.22@uniproject.edu', '$2b$12$6N/qYFJk9CRmIMbeBrVFeO07KADMDSnwvuhn5nJXnxQgA3USxnh.2', 'Charlie Martin (22)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:56.314262', '2026-10-09T05:47:56.314267') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('c46ab549-9ad6-4954-93fc-6207987142da', 'student.david.23@uniproject.edu', '$2b$12$grviWZ28dQhsXCga/E738ONUtLw6OiderS/qwmO50N5SkHbP/Gdei', 'David Robinson (23)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:56.846199', '2026-10-09T05:47:56.846208') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('f2dce289-47c1-494b-8b51-53a4d1546b48', 'student.emma.24@uniproject.edu', '$2b$12$rGdwNhLMDzOek4TPtgWZ3eFY/X1pujC6Xel3oAgwqqVcy9Q.evkEm', 'Emma Thomas (24)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:57.394499', '2026-10-09T05:47:57.394505') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('438ba644-d006-41d4-be6e-cd637ee9d3d5', 'student.frank.25@uniproject.edu', '$2b$12$BlPQY3C//0gD54LkS0NvAOEP9XRuig90e0O23WixdYNYiqq0kCTQW', 'Frank Harris (25)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:57.951583', '2026-10-09T05:47:57.951589') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('3ab5bdc0-1915-4618-959d-1e81865bfd52', 'student.grace.26@uniproject.edu', '$2b$12$c3UDXY5CaL3/mziOYxqI4upuSWXiqWUJlcjJHSAn2kDehZKMaNEmm', 'Grace Lewis (26)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:58.479696', '2026-10-09T05:47:58.479704') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('b39b0ceb-fa74-4ede-a178-67341db8f3b1', 'student.henry.27@uniproject.edu', '$2b$12$ycxfhL4d90rB.xv495TNJOhGD/nlCxQRvDQG2he7wAtIGr7WCyQnq', 'Henry Anderson (27)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:59.091391', '2026-10-09T05:47:59.091397') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('c7eed370-4837-4967-b3ed-96b93acac6c3', 'student.isabella.28@uniproject.edu', '$2b$12$I1dZcR44MRbfFvTPmijUR.pPg910NjXqnH0ax1O4PlXdvQizyzNhC', 'Isabella White (28)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:47:59.647783', '2026-10-09T05:47:59.647788') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('19363bd8-707b-4753-bfdf-3423d24218a0', 'student.jack.29@uniproject.edu', '$2b$12$.x5Hgk9K.DwYDCEWWHr55Ox42eJGYN2n/cl5Y..SxjLJwel4gAusO', 'Jack Clark (29)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:48:00.147761', '2026-10-09T05:48:00.147768') ON CONFLICT DO NOTHING;
INSERT INTO "users" ("id", "email", "password_hash", "full_name", "role_id", "is_active", "avatar_url", "phone", "bio", "created_at", "updated_at") VALUES ('de8a648a-636d-422c-b6ca-0055d613883d', 'student.alice.30@uniproject.edu', '$2b$12$DRV5L.RdJ3KOmd6OqlXpMuI7gL.9/JUGWJcbCJv6afl6AdBtyEt4G', 'Alice Taylor (30)', '2089f410-55b4-4fbd-b290-99e018ac3e7c', TRUE, NULL, NULL, NULL, '2026-10-09T05:48:00.685718', '2026-10-09T05:48:00.685724') ON CONFLICT DO NOTHING;

-- Table: audit_logs (6 rows)
INSERT INTO "audit_logs" ("id", "user_id", "action", "resource_type", "resource_id", "ip_address", "metadata_json", "created_at") VALUES ('cc0f921a-3cf0-4331-9e36-882e387e5bf9', 'c99f977f-fc91-44e9-8e39-27d69c2946ee', 'USER_LOGIN', 'USER', 'c99f977f-fc91-44e9-8e39-27d69c2946ee', '127.0.0.1', '{"email": "admin@uniproject.edu"}', '2026-10-09T05:56:20.660956') ON CONFLICT DO NOTHING;
INSERT INTO "audit_logs" ("id", "user_id", "action", "resource_type", "resource_id", "ip_address", "metadata_json", "created_at") VALUES ('15d28580-ef3d-459e-b379-e7b47e150001', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'USER_LOGIN', 'USER', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '127.0.0.1', '{"email": "student.alice@uniproject.edu"}', '2026-10-09T05:57:15.201599') ON CONFLICT DO NOTHING;
INSERT INTO "audit_logs" ("id", "user_id", "action", "resource_type", "resource_id", "ip_address", "metadata_json", "created_at") VALUES ('3fc1e171-7505-43e3-b345-ca38ecab4a81', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'USER_LOGIN', 'USER', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '127.0.0.1', '{"email": "student.alice@uniproject.edu"}', '2026-10-09T07:54:25.719417') ON CONFLICT DO NOTHING;
INSERT INTO "audit_logs" ("id", "user_id", "action", "resource_type", "resource_id", "ip_address", "metadata_json", "created_at") VALUES ('ae7a1512-f370-4add-8bc4-c9241b8b9b2c', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'USER_LOGIN', 'USER', 'ca311501-4960-41b9-a2ef-6dbee546e996', '127.0.0.1', '{"email": "teacher.smith@uniproject.edu"}', '2026-10-09T07:55:58.161949') ON CONFLICT DO NOTHING;
INSERT INTO "audit_logs" ("id", "user_id", "action", "resource_type", "resource_id", "ip_address", "metadata_json", "created_at") VALUES ('be928c59-e6aa-4998-88f2-8105a58a9796', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'USER_LOGIN', 'USER', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '127.0.0.1', '{"email": "student.alice@uniproject.edu"}', '2026-10-09T12:39:21.276420') ON CONFLICT DO NOTHING;
INSERT INTO "audit_logs" ("id", "user_id", "action", "resource_type", "resource_id", "ip_address", "metadata_json", "created_at") VALUES ('6707c349-dafd-4cdc-a414-68003deeb30b', 'c99f977f-fc91-44e9-8e39-27d69c2946ee', 'USER_LOGIN', 'USER', 'c99f977f-fc91-44e9-8e39-27d69c2946ee', '127.0.0.1', '{"email": "admin@uniproject.edu"}', '2026-10-09T12:49:15.353994') ON CONFLICT DO NOTHING;

-- Table: project_proposals (10 rows)
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('4f5009d7-b665-4637-8639-89be8c82bb0d', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'AI Medical Diagnosis Support Engine', 'Deep learning model utilizing CNNs and transformers for automated radiographic triage.', 'In modern hospitals, triage radiologists experience severe cognitive backlog.', 'A multi-modal vision-language architecture trained on DICOM imaging.', '["Build PyTorch classifier", "Develop FHIR interoperability gateway", "Clinical user testing"]', '["PyTorch", "FastAPI", "React", "PostgreSQL"]', 'Diagnostic precision model achieving >94% F1-score on pulmonary nodules.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'ca311501-4960-41b9-a2ef-6dbee546e996', NULL, 'APPROVED', '2026-10-09T05:48:00.902051', '2026-10-09T05:48:00.902060') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('81b89a42-d956-43cf-bb78-1537b6f40e4e', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'Autonomous Micro-Grid Power Balancer', 'Edge computing IoT mesh controlling distributed renewable photovoltaic storage.', 'Grid instability caused by erratic micro-generation peak loads.', 'Decentralized consensus algorithm executing dynamic load shedding.', '["Simulate grid topology", "Build ESP32 edge sensor firmwares", "Dashboard telemetry"]', '["C++", "Python", "MQTT", "TimescaleDB"]', '18% reduction in grid storage degradation and automated balancing.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', '7f37828c-360d-4330-a6bf-9884e33c8ed6', NULL, 'APPROVED', '2026-10-09T05:48:01.053449', '2026-10-09T05:48:01.053456') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('6b00f01a-155c-4af6-9041-b3b2b4420209', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'Zero-Knowledge Academic Credential Ledger', 'Verifiable zk-SNARK credential authentication without exposing student PII.', 'Transcript forgery and slow international verification workflows.', 'Decentralized cryptographic credential issuance complying with W3C DID.', '["Construct circuit constraints", "Implement smart contract issuer", "Verifier portal"]', '["Circom", "Solidity", "TypeScript", "Next.js"]', 'Cryptographic instant verification of degree transcripts with zero PII disclosure.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', NULL, 'APPROVED', '2026-10-09T05:48:01.423899', '2026-10-09T05:48:01.423908') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('da4ebaab-5da4-4548-a3d4-f225a43076c6', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'Adaptive Pedagogical Tutor for Neurodivergent Learners', 'Reinforcement learning engine adjusting pacing and multimodal sensory feeds for ADHD learners.', 'Standard LMS platforms lack sensory accommodation for divergent learning styles.', 'Real-time attention and comprehension feedback via contextual bandit policies.', '["Implement adaptive pacing algorithm", "React interactive quiz interface", "User study"]', '["React", "FastAPI", "scikit-learn", "TailwindCSS"]', 'Statistically significant retention improvement in focus study groups.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', NULL, 'APPROVED', '2026-10-09T05:48:01.637647', '2026-10-09T05:48:01.637653') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('bdffd628-c2ab-4d59-8360-0986a335a858', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'High-Throughput Distributed Graph Query Optimizer', 'Sub-millisecond query evaluation on trillion-edge social graph topologies.', 'Relational join bottlenecks on graph traversal queries.', 'Vectorized memory-mapped adjacency index with lock-free graph processing.', '["Benchmarking memory layouts", "Distributed partitioner", "Query compiler"]', '["Rust", "Python", "gRPC", "RocksDB"]', '5x latency reduction over conventional Neo4j graph deployments.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'e8926dcf-a163-4073-b335-9f555d60f8ab', NULL, 'APPROVED', '2026-10-09T05:48:01.852276', '2026-10-09T05:48:01.852285') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('cbcaed83-9a13-4a26-a6f3-275f1f828e37', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'Urban Traffic Optimization using Computer Vision', 'Real-time intersection analysis from public municipal cameras.', 'Traffic congestion in metropolitan centers causing carbon emissions.', 'Edge YOLOv8 camera analytics feeding dynamic traffic light cycle controllers.', '["YOLOv8 fine-tuning", "Simulation via SUMO", "Live control API"]', '["Python", "OpenCV", "FastAPI"]', 'Validated 12% commute time reduction in simulation.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'ca311501-4960-41b9-a2ef-6dbee546e996', NULL, 'SUBMITTED', '2026-10-09T05:48:02.068879', '2026-10-09T05:48:02.068886') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('60b3c9e5-c061-4bf9-bc64-5c471cd2373b', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'Privacy-Preserving Federated Healthcare Analytics', 'Train medical models across hospitals without transferring patient records.', 'Healthcare data privacy laws prevent central data aggregation.', 'Federated averaging with differential privacy noise injection.', '["Federated client prototype", "Aggregator server", "Differential privacy auditing"]', '["PySyft", "PyTorch", "Docker"]', 'Trained model matching 98% accuracy of centralized model.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', '7f37828c-360d-4330-a6bf-9884e33c8ed6', NULL, 'SUBMITTED', '2026-10-09T05:48:02.277093', '2026-10-09T05:48:02.277099') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('996195fa-ce29-4e7d-a407-b2c05d1201b4', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'Blockchain-Based University Carbon Footprint Tracker', 'Automated carbon offset accounting for campus facilities.', 'Campus sustainability goals lack transparent auditable metrics.', 'Smart contracts logging utility meter telemetry and verifiable carbon offsets.', '["Smart contract design", "IoT meter simulator", "Mobile student app"]', '["Solidity", "React Native", "Node.js"]', 'Real-time carbon disclosure dashboard for university facilities.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', NULL, 'UNDER_REVIEW', '2026-10-09T05:48:02.487683', '2026-10-09T05:48:02.487692') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('fc5d2afe-5909-4646-a577-48a04352d497', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'Automated Software Vulnerability Patch Synthesis', 'LLM-assisted code repair for common CWE security vulnerabilities.', 'Zero-day vulnerability backlogs overwhelm security response teams.', 'RAG-guided code patch generator with automated unit test verification.', '["Vulnerability dataset collection", "Prompt pipeline", "Sandboxed evaluation"]', '["Python", "FastAPI", "Docker"]', 'Automated test-passing patch generation on 60% of benchmark CWEs.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', NULL, 'REVISION_REQUESTED', '2026-10-09T05:48:02.627570', '2026-10-09T05:48:02.627575') ON CONFLICT DO NOTHING;
INSERT INTO "project_proposals" ("id", "student_id", "title", "abstract", "problem_statement", "proposed_solution", "objectives", "technologies", "expected_outcome", "innovation", "estimated_duration", "required_resources", "category", "department_id", "preferred_teacher_id", "alternative_teacher_id", "status", "created_at", "updated_at") VALUES ('3f734f81-ae02-4bdf-b465-a0262aaaafca', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', 'Low-Cost Drone Swarm for Agricultural Crop Health', 'Multispectral aerial inspection of crop fields using sub-$100 UAVs.', 'Commercial agricultural imaging equipment is cost-prohibitive for smallholder farms.', 'Cooperative autonomous UAV formation with NDVI vegetation index processing.', '["Swarm routing protocol", "NDVI sensor integration", "Web map dashboard"]', '["Python", "ROS2", "React", "Mapbox"]', 'High-resolution NDVI orthomosaic maps at 1/10th market cost.', 'High potential academic and practical application.', '6 Months', NULL, 'Computer Science', 'e769dc65-83d3-460a-82df-7404d432abc3', 'e8926dcf-a163-4073-b335-9f555d60f8ab', NULL, 'DRAFT', '2026-10-09T05:48:02.772765', '2026-10-09T05:48:02.772772') ON CONFLICT DO NOTHING;

-- Table: student_profiles (30 rows)
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('28dcaf2a-aff5-4469-bd0a-18a6dc6b9d4e', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'STU-2026-1001', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('4bd832f2-7aba-4ea3-815a-f1e30ad8ae38', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'STU-2026-1002', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('ec952202-76e5-4b8b-ae37-4be425307b31', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'STU-2026-1003', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('17c44e3a-16b2-4c78-b9a3-13baef4550c5', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'STU-2026-1004', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('b6540a3c-4c04-4d46-8055-911f655bd749', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'STU-2026-1005', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('a87720b0-4c2c-48a3-a2dc-c334d2bc695b', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'STU-2026-1006', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('e9b8434e-ac63-49ac-913c-9448e8d696c3', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'STU-2026-1007', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('59306348-89e6-4770-a51d-cfec3e419e44', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'STU-2026-1008', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('e04556ff-7166-4a13-bbee-b86a94a92936', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'STU-2026-1009', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('e287afc7-ed7d-4a96-adb3-7cc80108e987', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', 'STU-2026-1010', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('2f5e3b95-e428-40d1-bee0-f0272f8ad619', '29d7b19b-50ea-405d-97b0-1b087fd7d7d5', 'STU-2026-1011', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('981c0e56-919f-4e16-8a18-41222d2d5756', '09b17ee9-ae74-4cb9-9de9-4e9d819425b9', 'STU-2026-1012', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('07bfab2f-b7fb-43f0-bbb5-81a5780d1aaf', 'c4fc3185-0905-4e82-9da2-422461072bf4', 'STU-2026-1013', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('bd9d2b77-c2a0-484c-910e-9e821a5185a4', '5273870e-2c7e-4ead-b76c-257e28c978b8', 'STU-2026-1014', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('23c21c57-bf6c-425b-ad7f-1637f7867b87', '914d0179-d793-47c2-8d5a-334d2fd5fb31', 'STU-2026-1015', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('dc85230a-4809-40a5-9cd2-3c272879250e', '3513a3fc-d16f-4c66-9465-9ccd287ee61d', 'STU-2026-1016', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('606251d4-687f-4dca-95c9-6f90c597210a', '79a7c92c-bdd5-4b54-b6ef-9aa6dabe05a4', 'STU-2026-1017', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('eca693fe-0756-4245-b217-961b00461be8', '0e253d3c-fc12-4877-96e5-b8838bb627aa', 'STU-2026-1018', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('2db3b3f5-dcc7-4903-9988-66196745653b', '0e76fef1-81ae-4844-b551-1158e30ccbaa', 'STU-2026-1019', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('784d3ebf-9d25-4770-8dbc-cfc6f5800088', 'aeb35ce6-5006-40ed-b0a2-24cd855236be', 'STU-2026-1020', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('627351c1-b0fe-4d91-bd3d-21cb696f6d3c', 'f1dfc135-7d2f-4251-8dd3-dcfba8ae8b92', 'STU-2026-1021', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('5c64a9da-26a4-4ea4-8b13-e2c71ec058ab', 'facc1518-8088-4da0-948d-b848f391cdd3', 'STU-2026-1022', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('8977092c-a988-4d2c-b96a-ce3b86a7f98c', 'c46ab549-9ad6-4954-93fc-6207987142da', 'STU-2026-1023', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('f3a5e44c-e812-48a8-9972-a0c9eab086ca', 'f2dce289-47c1-494b-8b51-53a4d1546b48', 'STU-2026-1024', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('d562397c-50a1-4565-bebc-e6b540c40736', '438ba644-d006-41d4-be6e-cd637ee9d3d5', 'STU-2026-1025', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('a58f9c75-01fa-4a51-a231-8ec71cfc9067', '3ab5bdc0-1915-4618-959d-1e81865bfd52', 'STU-2026-1026', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('5d44ca75-72be-4883-a96c-396632a234be', 'b39b0ceb-fa74-4ede-a178-67341db8f3b1', 'STU-2026-1027', '0dc229f8-c327-42b3-b69a-b8151b233517', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('be9fafa4-8a6e-482d-b896-5d44ef9df36c', 'c7eed370-4837-4967-b3ed-96b93acac6c3', 'STU-2026-1028', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('102d24ab-45a9-49de-ab43-8a8aca5991b3', '19363bd8-707b-4753-bfdf-3423d24218a0', 'STU-2026-1029', 'b2791b4c-b30b-41cf-940d-1b1f6bcccbeb', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;
INSERT INTO "student_profiles" ("id", "user_id", "student_id_number", "department_id", "academic_year_id", "enrollment_year") VALUES ('31517fce-8ea2-4d65-91e0-f03d18fad337', 'de8a648a-636d-422c-b6ca-0055d613883d', 'STU-2026-1030', 'df3d92c3-fde8-4b97-850e-1cbce1104f8c', '01aec152-7240-40e8-8338-fb9d9a2c4646', 2026) ON CONFLICT DO NOTHING;

-- Table: teacher_profiles (5 rows)
INSERT INTO "teacher_profiles" ("id", "user_id", "faculty_id_number", "department_id", "designation", "max_supervision_capacity") VALUES ('2a01c9df-9e9a-4598-91db-69015c62c1f4', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'FAC-001', 'e769dc65-83d3-460a-82df-7404d432abc3', 'Professor & Dept Chair', 10) ON CONFLICT DO NOTHING;
INSERT INTO "teacher_profiles" ("id", "user_id", "faculty_id_number", "department_id", "designation", "max_supervision_capacity") VALUES ('cb96478e-073c-4a17-8b12-de49db3e3370', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'FAC-002', 'e769dc65-83d3-460a-82df-7404d432abc3', 'Associate Professor (AI)', 10) ON CONFLICT DO NOTHING;
INSERT INTO "teacher_profiles" ("id", "user_id", "faculty_id_number", "department_id", "designation", "max_supervision_capacity") VALUES ('a91dfc1f-90b4-4120-b32d-cd38568e1c41', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'FAC-003', 'e769dc65-83d3-460a-82df-7404d432abc3', 'Assistant Professor (Systems)', 10) ON CONFLICT DO NOTHING;
INSERT INTO "teacher_profiles" ("id", "user_id", "faculty_id_number", "department_id", "designation", "max_supervision_capacity") VALUES ('209ae828-5212-4be9-845b-ad979a69ce07', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'FAC-004', 'e769dc65-83d3-460a-82df-7404d432abc3', 'Associate Professor (Security)', 10) ON CONFLICT DO NOTHING;
INSERT INTO "teacher_profiles" ("id", "user_id", "faculty_id_number", "department_id", "designation", "max_supervision_capacity") VALUES ('60bff734-8971-4fe9-8e26-7800e39d4e08', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'FAC-005', 'e769dc65-83d3-460a-82df-7404d432abc3', 'Professor (Software Eng)', 10) ON CONFLICT DO NOTHING;

-- Table: projects (5 rows)
INSERT INTO "projects" ("id", "proposal_id", "title", "description", "department_id", "academic_year_id", "teacher_id", "status", "health_score", "created_at", "updated_at") VALUES ('21e96773-86be-487e-9c6b-9a93ae158ca3', '81b89a42-d956-43cf-bb78-1537b6f40e4e', 'Autonomous Micro-Grid Power Balancer', 'Decentralized consensus algorithm executing dynamic load shedding.', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'ACTIVE', 92.5, '2026-10-09T05:48:05.900895', '2026-10-09T05:48:05.900903') ON CONFLICT DO NOTHING;
INSERT INTO "projects" ("id", "proposal_id", "title", "description", "department_id", "academic_year_id", "teacher_id", "status", "health_score", "created_at", "updated_at") VALUES ('bd23d1c1-8d80-4c92-9974-7758040610c2', '6b00f01a-155c-4af6-9041-b3b2b4420209', 'Zero-Knowledge Academic Credential Ledger', 'Decentralized cryptographic credential issuance complying with W3C DID.', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'ACTIVE', 92.5, '2026-10-09T05:48:07.291234', '2026-10-09T05:48:07.291247') ON CONFLICT DO NOTHING;
INSERT INTO "projects" ("id", "proposal_id", "title", "description", "department_id", "academic_year_id", "teacher_id", "status", "health_score", "created_at", "updated_at") VALUES ('2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'da4ebaab-5da4-4548-a3d4-f225a43076c6', 'Adaptive Pedagogical Tutor for Neurodivergent Learners', 'Real-time attention and comprehension feedback via contextual bandit policies.', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'ACTIVE', 92.5, '2026-10-09T05:48:08.638979', '2026-10-09T05:48:08.638987') ON CONFLICT DO NOTHING;
INSERT INTO "projects" ("id", "proposal_id", "title", "description", "department_id", "academic_year_id", "teacher_id", "status", "health_score", "created_at", "updated_at") VALUES ('fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'bdffd628-c2ab-4d59-8360-0986a335a858', 'High-Throughput Distributed Graph Query Optimizer', 'Vectorized memory-mapped adjacency index with lock-free graph processing.', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'ACTIVE', 92.5, '2026-10-09T05:48:09.985181', '2026-10-09T05:48:09.985189') ON CONFLICT DO NOTHING;
INSERT INTO "projects" ("id", "proposal_id", "title", "description", "department_id", "academic_year_id", "teacher_id", "status", "health_score", "created_at", "updated_at") VALUES ('042389eb-2ac0-4c55-bfc0-e5098bc95a8c', '4f5009d7-b665-4637-8639-89be8c82bb0d', 'AI Medical Diagnosis Support Engine', 'A multi-modal vision-language architecture trained on DICOM imaging.', 'e769dc65-83d3-460a-82df-7404d432abc3', '01aec152-7240-40e8-8338-fb9d9a2c4646', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'ACTIVE', 54.8, '2026-10-09T05:48:03.138986', '2026-10-09T12:41:41.071607') ON CONFLICT DO NOTHING;

-- Table: proposal_history (24 rows)
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('a27579be-6b8d-466b-9e5a-daeb95452442', '4f5009d7-b665-4637-8639-89be8c82bb0d', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:01.123162') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('1495a485-6edd-4a98-92a3-862b7b8e781a', '4f5009d7-b665-4637-8639-89be8c82bb0d', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:01.123177') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('d8e9990d-839e-4818-89d5-9c1ba35ccfac', '4f5009d7-b665-4637-8639-89be8c82bb0d', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'PROPOSAL_APPROVED', 'SUBMITTED', 'APPROVED', '2026-10-09T05:48:01.123184') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('ec7e744a-1df6-4596-842c-6fc96835b3ea', '81b89a42-d956-43cf-bb78-1537b6f40e4e', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:01.494940') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('58a9f8b2-b833-4ff9-9cf0-ad2b99c8962d', '81b89a42-d956-43cf-bb78-1537b6f40e4e', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:01.494958') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('2fa3e64e-b9bf-4371-908b-3621179b42c3', '81b89a42-d956-43cf-bb78-1537b6f40e4e', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'PROPOSAL_APPROVED', 'SUBMITTED', 'APPROVED', '2026-10-09T05:48:01.494967') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('cd07a68e-6bec-46bd-886a-a733f43d7ced', '6b00f01a-155c-4af6-9041-b3b2b4420209', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:01.709404') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('f4669770-35c6-4941-8f7c-d6461f34e9e0', '6b00f01a-155c-4af6-9041-b3b2b4420209', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:01.709421') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('d924e8d2-e7b8-4fba-9924-3c24151a3d38', '6b00f01a-155c-4af6-9041-b3b2b4420209', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'PROPOSAL_APPROVED', 'SUBMITTED', 'APPROVED', '2026-10-09T05:48:01.709429') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('22e226ea-f0d8-4f38-b314-908bf67ac537', 'da4ebaab-5da4-4548-a3d4-f225a43076c6', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:01.923143') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('7e4d98be-5ae9-4303-821a-029fe3634b2d', 'da4ebaab-5da4-4548-a3d4-f225a43076c6', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:01.923159') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('5fb6130e-be11-4f84-8c38-507ea466b147', 'da4ebaab-5da4-4548-a3d4-f225a43076c6', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'PROPOSAL_APPROVED', 'SUBMITTED', 'APPROVED', '2026-10-09T05:48:01.923170') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('f977ad6d-9d39-4cc1-ae32-4c683b76261b', 'bdffd628-c2ab-4d59-8360-0986a335a858', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:02.137998') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('e369913b-136b-4c01-a8b7-f9b72d1c679b', 'bdffd628-c2ab-4d59-8360-0986a335a858', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:02.138009') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('e24b576a-0905-4e7b-939b-85e8ae3ec81e', 'bdffd628-c2ab-4d59-8360-0986a335a858', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'PROPOSAL_APPROVED', 'SUBMITTED', 'APPROVED', '2026-10-09T05:48:02.138015') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('cad09bcc-0a8a-4adf-b443-59c97b5cf3d1', 'cbcaed83-9a13-4a26-a6f3-275f1f828e37', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:02.349499') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('9d59ba5a-8f2f-4053-9e75-8b82a4c8ac6b', 'cbcaed83-9a13-4a26-a6f3-275f1f828e37', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:02.349510') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('b93e1659-fc3f-4144-84f2-f994a1f66959', '60b3c9e5-c061-4bf9-bc64-5c471cd2373b', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:02.556147') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('673f171b-aa45-4a75-9348-fabb2b2adaae', '60b3c9e5-c061-4bf9-bc64-5c471cd2373b', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:02.556162') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('7acffb02-ce8d-4129-8019-0813c8f029d4', '996195fa-ce29-4e7d-a407-b2c05d1201b4', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:02.699981') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('b49afb0a-a986-4ee2-be6a-0609a652f434', '996195fa-ce29-4e7d-a407-b2c05d1201b4', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:02.699998') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('b5372748-7ffe-4f82-9ffa-727167eb7f29', 'fc5d2afe-5909-4646-a577-48a04352d497', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:02.852203') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('f3f356b5-4aa8-448a-bdb6-31f53b5005f5', 'fc5d2afe-5909-4646-a577-48a04352d497', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'PROPOSAL_SUBMITTED', 'DRAFT', 'SUBMITTED', '2026-10-09T05:48:02.852216') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_history" ("id", "proposal_id", "actor_id", "action", "previous_status", "new_status", "created_at") VALUES ('32392d37-f9c9-46c7-bd46-1ddaf411e928', '3f734f81-ae02-4bdf-b465-a0262aaaafca', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', 'PROPOSAL_CREATED', NULL, 'DRAFT', '2026-10-09T05:48:02.999023') ON CONFLICT DO NOTHING;

-- Table: proposal_reviews (6 rows)
INSERT INTO "proposal_reviews" ("id", "proposal_id", "reviewer_id", "decision", "comments", "created_at") VALUES ('6303861d-ceb1-4ce2-848f-20afbaa87dc7', '4f5009d7-b665-4637-8639-89be8c82bb0d', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'APPROVED', 'Excellent theoretical formulation and realistic timeline. Approved for Phase 1 execution.', '2026-10-09T05:48:01.280994') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_reviews" ("id", "proposal_id", "reviewer_id", "decision", "comments", "created_at") VALUES ('f240ecb1-f840-4fa3-a200-cd300566711f', '81b89a42-d956-43cf-bb78-1537b6f40e4e', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'APPROVED', 'Excellent theoretical formulation and realistic timeline. Approved for Phase 1 execution.', '2026-10-09T05:48:01.565724') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_reviews" ("id", "proposal_id", "reviewer_id", "decision", "comments", "created_at") VALUES ('d0ee24f9-9be2-4734-96e0-f1029a4ab43c', '6b00f01a-155c-4af6-9041-b3b2b4420209', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'APPROVED', 'Excellent theoretical formulation and realistic timeline. Approved for Phase 1 execution.', '2026-10-09T05:48:01.780425') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_reviews" ("id", "proposal_id", "reviewer_id", "decision", "comments", "created_at") VALUES ('858bb817-3d75-48c2-90d7-bb39128c0978', 'da4ebaab-5da4-4548-a3d4-f225a43076c6', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'APPROVED', 'Excellent theoretical formulation and realistic timeline. Approved for Phase 1 execution.', '2026-10-09T05:48:01.996361') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_reviews" ("id", "proposal_id", "reviewer_id", "decision", "comments", "created_at") VALUES ('f6dbb0c3-f7b2-44f8-83ae-6e753f3632dc', 'bdffd628-c2ab-4d59-8360-0986a335a858', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'APPROVED', 'Excellent theoretical formulation and realistic timeline. Approved for Phase 1 execution.', '2026-10-09T05:48:02.206402') ON CONFLICT DO NOTHING;
INSERT INTO "proposal_reviews" ("id", "proposal_id", "reviewer_id", "decision", "comments", "created_at") VALUES ('38d37219-3bd2-41b2-8391-2287bc3c16fd', 'fc5d2afe-5909-4646-a577-48a04352d497', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'REVISION_REQUESTED', 'Please clarify your sandboxing security guarantees and provide 3 additional evaluation benchmarks.', '2026-10-09T05:48:02.928052') ON CONFLICT DO NOTHING;

-- Table: ai_insights (5 rows)
INSERT INTO "ai_insights" ("id", "project_id", "category", "summary", "recommendations", "created_at") VALUES ('0f65d0e8-d64c-43b5-9593-397d77947582', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'PROGRESS_EXCELLENT', 'Sprint cadence is high. Phase 1 completed on time. Model baseline is tracking well.', '["Proceed with API endpoint tests", "Schedule mock presentation for midterm defense"]', '2026-10-09T05:48:05.317047') ON CONFLICT DO NOTHING;
INSERT INTO "ai_insights" ("id", "project_id", "category", "summary", "recommendations", "created_at") VALUES ('edbfbda9-aae1-4e60-be77-f7813c8f4746', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'PROGRESS_EXCELLENT', 'Sprint cadence is high. Phase 1 completed on time. Model baseline is tracking well.', '["Proceed with API endpoint tests", "Schedule mock presentation for midterm defense"]', '2026-10-09T05:48:07.012446') ON CONFLICT DO NOTHING;
INSERT INTO "ai_insights" ("id", "project_id", "category", "summary", "recommendations", "created_at") VALUES ('c83da448-a4a9-44bb-920d-424060a15315', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'PROGRESS_EXCELLENT', 'Sprint cadence is high. Phase 1 completed on time. Model baseline is tracking well.', '["Proceed with API endpoint tests", "Schedule mock presentation for midterm defense"]', '2026-10-09T05:48:08.361590') ON CONFLICT DO NOTHING;
INSERT INTO "ai_insights" ("id", "project_id", "category", "summary", "recommendations", "created_at") VALUES ('d14c159b-0952-47e5-b445-03cd839116ac', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'PROGRESS_EXCELLENT', 'Sprint cadence is high. Phase 1 completed on time. Model baseline is tracking well.', '["Proceed with API endpoint tests", "Schedule mock presentation for midterm defense"]', '2026-10-09T05:48:09.703160') ON CONFLICT DO NOTHING;
INSERT INTO "ai_insights" ("id", "project_id", "category", "summary", "recommendations", "created_at") VALUES ('142e2354-e5b6-4c7c-929c-d77676356821', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'PROGRESS_EXCELLENT', 'Sprint cadence is high. Phase 1 completed on time. Model baseline is tracking well.', '["Proceed with API endpoint tests", "Schedule mock presentation for midterm defense"]', '2026-10-09T05:48:11.102499') ON CONFLICT DO NOTHING;

-- Table: conversations (5 rows)
INSERT INTO "conversations" ("id", "project_id", "type", "title", "created_at") VALUES ('3c3351cf-9ec9-429e-9442-df01ac55f7e0', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'PROJECT', 'General - AI Medical Diagnosis Support Engine', '2026-10-09T05:48:03.285625') ON CONFLICT DO NOTHING;
INSERT INTO "conversations" ("id", "project_id", "type", "title", "created_at") VALUES ('a4015920-772a-4877-a4fa-03ba08d23ee1', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'PROJECT', 'General - Autonomous Micro-Grid Power Balancer', '2026-10-09T05:48:05.975486') ON CONFLICT DO NOTHING;
INSERT INTO "conversations" ("id", "project_id", "type", "title", "created_at") VALUES ('b49684f6-0b47-45eb-b953-d4a8f6bb3698', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'PROJECT', 'General - Zero-Knowledge Academic Credential Ledger', '2026-10-09T05:48:07.361775') ON CONFLICT DO NOTHING;
INSERT INTO "conversations" ("id", "project_id", "type", "title", "created_at") VALUES ('cc9d20b3-bf9c-4aaa-a2bc-11106d438a3f', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'PROJECT', 'General - Adaptive Pedagogical Tutor for Neurodivergent Learners', '2026-10-09T05:48:08.711360') ON CONFLICT DO NOTHING;
INSERT INTO "conversations" ("id", "project_id", "type", "title", "created_at") VALUES ('767a0c12-d2f3-4e09-bf16-fea059fff217', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'PROJECT', 'General - High-Throughput Distributed Graph Query Optimizer', '2026-10-09T05:48:10.056250') ON CONFLICT DO NOTHING;

-- Table: documents (5 rows)
INSERT INTO "documents" ("id", "project_id", "uploaded_by_id", "title", "folder", "file_name", "file_size", "mime_type", "storage_path", "storage_url", "version", "is_latest", "created_at") VALUES ('2433d05c-519a-4ac1-b29a-8d040955c38f', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'System Architecture & Requirements Specification - AI Medical Diagnosis Support Engine', 'Requirements', 'requirements_v1.txt', 14200, 'text/plain', 'storage_uploads/demo_requirements.txt', NULL, 1, TRUE, '2026-10-09T05:48:04.733869') ON CONFLICT DO NOTHING;
INSERT INTO "documents" ("id", "project_id", "uploaded_by_id", "title", "folder", "file_name", "file_size", "mime_type", "storage_path", "storage_url", "version", "is_latest", "created_at") VALUES ('035698b3-24b1-4ab0-b898-4b6456b4abf8', '21e96773-86be-487e-9c6b-9a93ae158ca3', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'System Architecture & Requirements Specification - Autonomous Micro-Grid Power Balancer', 'Requirements', 'requirements_v1.txt', 14200, 'text/plain', 'storage_uploads/demo_requirements.txt', NULL, 1, TRUE, '2026-10-09T05:48:06.726992') ON CONFLICT DO NOTHING;
INSERT INTO "documents" ("id", "project_id", "uploaded_by_id", "title", "folder", "file_name", "file_size", "mime_type", "storage_path", "storage_url", "version", "is_latest", "created_at") VALUES ('8942713c-1111-42cb-88a4-4d625bac34b5', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'System Architecture & Requirements Specification - Zero-Knowledge Academic Credential Ledger', 'Requirements', 'requirements_v1.txt', 14200, 'text/plain', 'storage_uploads/demo_requirements.txt', NULL, 1, TRUE, '2026-10-09T05:48:08.075300') ON CONFLICT DO NOTHING;
INSERT INTO "documents" ("id", "project_id", "uploaded_by_id", "title", "folder", "file_name", "file_size", "mime_type", "storage_path", "storage_url", "version", "is_latest", "created_at") VALUES ('b155874c-1260-48c6-88df-8609c35530f7', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'System Architecture & Requirements Specification - Adaptive Pedagogical Tutor for Neurodivergent Learners', 'Requirements', 'requirements_v1.txt', 14200, 'text/plain', 'storage_uploads/demo_requirements.txt', NULL, 1, TRUE, '2026-10-09T05:48:09.424005') ON CONFLICT DO NOTHING;
INSERT INTO "documents" ("id", "project_id", "uploaded_by_id", "title", "folder", "file_name", "file_size", "mime_type", "storage_path", "storage_url", "version", "is_latest", "created_at") VALUES ('10935719-d74f-4600-9fb1-b3b2ac87f3ce', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'System Architecture & Requirements Specification - High-Throughput Distributed Graph Query Optimizer', 'Requirements', 'requirements_v1.txt', 14200, 'text/plain', 'storage_uploads/demo_requirements.txt', NULL, 1, TRUE, '2026-10-09T05:48:10.776058') ON CONFLICT DO NOTHING;

-- Table: meetings (5 rows)
INSERT INTO "meetings" ("id", "project_id", "organizer_id", "title", "date", "start_time", "end_time", "location", "agenda", "status", "created_at") VALUES ('d2e60fe4-0a7d-4b79-8cd6-a236b04c0102', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'Bi-Weekly Milestone Review', '2026-10-13', '14:00', '15:00', 'Faculty Hall Room 402 / Zoom Link', 'Review baseline evaluation results and approve sprint 2 deliverables.', 'SCHEDULED', '2026-10-09T05:48:05.027711') ON CONFLICT DO NOTHING;
INSERT INTO "meetings" ("id", "project_id", "organizer_id", "title", "date", "start_time", "end_time", "location", "agenda", "status", "created_at") VALUES ('ffc20847-0f81-4cb5-91a9-2b4ac2d77f32', '21e96773-86be-487e-9c6b-9a93ae158ca3', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'Bi-Weekly Milestone Review', '2026-10-13', '14:00', '15:00', 'Faculty Hall Room 402 / Zoom Link', 'Review baseline evaluation results and approve sprint 2 deliverables.', 'SCHEDULED', '2026-10-09T05:48:06.869452') ON CONFLICT DO NOTHING;
INSERT INTO "meetings" ("id", "project_id", "organizer_id", "title", "date", "start_time", "end_time", "location", "agenda", "status", "created_at") VALUES ('7d06723e-59bd-411d-bff7-7b691be2a177', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'Bi-Weekly Milestone Review', '2026-10-13', '14:00', '15:00', 'Faculty Hall Room 402 / Zoom Link', 'Review baseline evaluation results and approve sprint 2 deliverables.', 'SCHEDULED', '2026-10-09T05:48:08.215908') ON CONFLICT DO NOTHING;
INSERT INTO "meetings" ("id", "project_id", "organizer_id", "title", "date", "start_time", "end_time", "location", "agenda", "status", "created_at") VALUES ('fe6c9939-d674-41d8-9d54-16968a0d50d5', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'Bi-Weekly Milestone Review', '2026-10-13', '14:00', '15:00', 'Faculty Hall Room 402 / Zoom Link', 'Review baseline evaluation results and approve sprint 2 deliverables.', 'SCHEDULED', '2026-10-09T05:48:09.565360') ON CONFLICT DO NOTHING;
INSERT INTO "meetings" ("id", "project_id", "organizer_id", "title", "date", "start_time", "end_time", "location", "agenda", "status", "created_at") VALUES ('89d4e32d-bf23-4ffc-b7a3-e6966bcc7921', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'Bi-Weekly Milestone Review', '2026-10-13', '14:00', '15:00', 'Faculty Hall Room 402 / Zoom Link', 'Review baseline evaluation results and approve sprint 2 deliverables.', 'SCHEDULED', '2026-10-09T05:48:10.941526') ON CONFLICT DO NOTHING;

-- Table: milestones (15 rows)
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('448056c0-eebe-4ea1-ad1d-885640ebc85e', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'Phase 1: Architecture & Requirements Specification', 'Finalize system architecture diagrams, data pipelines, and threat models.', '2026-09-29', '2026-10-01', 'COMPLETED', 100.0, '2026-10-09T05:48:04.152568', '2026-10-09T05:48:04.152574') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('40e159a4-a669-48f6-84b9-a54d36180d15', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'Phase 3: Integration, Full-Stack Evaluation & Final Report', 'End-to-end integration, performance profiling, and defense presentation preparation.', '2026-12-08', NULL, 'PENDING', 0.0, '2026-10-09T05:48:04.152592', '2026-10-09T05:48:04.152594') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('f4d60623-ac0a-4e30-b184-a9c661bf97cc', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'Phase 1: Architecture & Requirements Specification', 'Finalize system architecture diagrams, data pipelines, and threat models.', '2026-09-29', '2026-10-01', 'COMPLETED', 100.0, '2026-10-09T05:48:06.409421', '2026-10-09T05:48:06.409427') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('adabb322-15fc-4a85-b923-bda01beb189c', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'Phase 2: Core Algorithm Prototype & Benchmark Setup', 'Implement baseline models, evaluation harness, and test dataset loaders.', '2026-10-29', NULL, 'IN_PROGRESS', 60.0, '2026-10-09T05:48:06.409435', '2026-10-09T05:48:06.409436') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('976dafc3-fbd2-47e4-8125-1a2f55d895e5', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'Phase 3: Integration, Full-Stack Evaluation & Final Report', 'End-to-end integration, performance profiling, and defense presentation preparation.', '2026-12-08', NULL, 'PENDING', 0.0, '2026-10-09T05:48:06.409442', '2026-10-09T05:48:06.409443') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('88ec5e4f-73b0-4e31-94d5-24d781892210', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'Phase 1: Architecture & Requirements Specification', 'Finalize system architecture diagrams, data pipelines, and threat models.', '2026-09-29', '2026-10-01', 'COMPLETED', 100.0, '2026-10-09T05:48:07.784830', '2026-10-09T05:48:07.784835') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('95b98bc6-6428-481e-93a0-d76a02e1f25e', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'Phase 2: Core Algorithm Prototype & Benchmark Setup', 'Implement baseline models, evaluation harness, and test dataset loaders.', '2026-10-29', NULL, 'IN_PROGRESS', 60.0, '2026-10-09T05:48:07.784842', '2026-10-09T05:48:07.784843') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('0555b6b7-a2b3-4c97-9903-96738679b836', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'Phase 3: Integration, Full-Stack Evaluation & Final Report', 'End-to-end integration, performance profiling, and defense presentation preparation.', '2026-12-08', NULL, 'PENDING', 0.0, '2026-10-09T05:48:07.784849', '2026-10-09T05:48:07.784850') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('a0a9351e-576c-4125-b886-59692a07be9d', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'Phase 1: Architecture & Requirements Specification', 'Finalize system architecture diagrams, data pipelines, and threat models.', '2026-09-29', '2026-10-01', 'COMPLETED', 100.0, '2026-10-09T05:48:09.135916', '2026-10-09T05:48:09.135924') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('8b137a44-ba03-41d5-90f1-060cf26464c2', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'Phase 2: Core Algorithm Prototype & Benchmark Setup', 'Implement baseline models, evaluation harness, and test dataset loaders.', '2026-10-29', NULL, 'IN_PROGRESS', 60.0, '2026-10-09T05:48:09.135939', '2026-10-09T05:48:09.135941') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('ba461937-5090-4ea5-adb8-bb214d6ff196', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'Phase 3: Integration, Full-Stack Evaluation & Final Report', 'End-to-end integration, performance profiling, and defense presentation preparation.', '2026-12-08', NULL, 'PENDING', 0.0, '2026-10-09T05:48:09.135952', '2026-10-09T05:48:09.135955') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('108e3a9d-81db-442f-931f-55f9a6b28ec1', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'Phase 1: Architecture & Requirements Specification', 'Finalize system architecture diagrams, data pipelines, and threat models.', '2026-09-29', '2026-10-01', 'COMPLETED', 100.0, '2026-10-09T05:48:10.476176', '2026-10-09T05:48:10.476182') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('812777ba-d762-4471-8e1b-b1fdb50284b1', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'Phase 2: Core Algorithm Prototype & Benchmark Setup', 'Implement baseline models, evaluation harness, and test dataset loaders.', '2026-10-29', NULL, 'IN_PROGRESS', 60.0, '2026-10-09T05:48:10.476189', '2026-10-09T05:48:10.476190') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('8debffc6-3dfe-4b61-9c58-00013e62c2c7', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'Phase 3: Integration, Full-Stack Evaluation & Final Report', 'End-to-end integration, performance profiling, and defense presentation preparation.', '2026-12-08', NULL, 'PENDING', 0.0, '2026-10-09T05:48:10.476196', '2026-10-09T05:48:10.476197') ON CONFLICT DO NOTHING;
INSERT INTO "milestones" ("id", "project_id", "title", "description", "planned_date", "actual_completion_date", "status", "progress", "created_at", "updated_at") VALUES ('f6b9206a-f3c6-4c76-b098-0211a6b711f5', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'Phase 2: Core Algorithm Prototype & Benchmark Setup', 'Implement baseline models, evaluation harness, and test dataset loaders.', '2026-10-29', NULL, 'IN_PROGRESS', 50.0, '2026-10-09T05:48:04.152584', '2026-10-09T12:42:44.805720') ON CONFLICT DO NOTHING;

-- Table: notifications (6 rows)
INSERT INTO "notifications" ("id", "user_id", "project_id", "title", "message", "type", "link", "is_read", "created_at") VALUES ('c78d2dc3-1859-4a94-a791-7bacb85a3fb7', '494ef6fd-1d66-4c00-bbfd-1031451c3467', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'Milestone Review Scheduled', 'Professor Dr. Brenda Jones scheduled a milestone review for 2026-10-13 at 14:00.', 'MEETING_SCHEDULED', '/projects/21e96773-86be-487e-9c6b-9a93ae158ca3/meetings', FALSE, '2026-10-09T05:48:07.219489') ON CONFLICT DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "project_id", "title", "message", "type", "link", "is_read", "created_at") VALUES ('d63477b3-f9e2-4081-ab88-5c75082258a7', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'Milestone Review Scheduled', 'Professor Dr. Carlos Garcia scheduled a milestone review for 2026-10-13 at 14:00.', 'MEETING_SCHEDULED', '/projects/bd23d1c1-8d80-4c92-9974-7758040610c2/meetings', FALSE, '2026-10-09T05:48:08.570485') ON CONFLICT DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "project_id", "title", "message", "type", "link", "is_read", "created_at") VALUES ('ec619dd8-7ef1-4ad9-8873-c0da0e5683a3', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'Milestone Review Scheduled', 'Professor Dr. Diane Miller scheduled a milestone review for 2026-10-13 at 14:00.', 'MEETING_SCHEDULED', '/projects/2968176a-ea70-41ee-961f-2c8b3a33d6ed/meetings', FALSE, '2026-10-09T05:48:09.915396') ON CONFLICT DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "project_id", "title", "message", "type", "link", "is_read", "created_at") VALUES ('5e235dbe-5894-49ba-89f6-646f6eec1106', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'Milestone Review Scheduled', 'Professor Dr. Eric Zhao scheduled a milestone review for 2026-10-13 at 14:00.', 'MEETING_SCHEDULED', '/projects/fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b/meetings', FALSE, '2026-10-09T05:48:11.309071') ON CONFLICT DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "project_id", "title", "message", "type", "link", "is_read", "created_at") VALUES ('66dacc39-332c-4202-a493-db24a19f143b', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'Milestone Review Scheduled', 'Professor Dr. Alan Smith scheduled a milestone review for 2026-10-13 at 14:00.', 'MEETING_SCHEDULED', '/projects/042389eb-2ac0-4c55-bfc0-e5098bc95a8c/meetings', TRUE, '2026-10-09T05:48:05.759097') ON CONFLICT DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "project_id", "title", "message", "type", "link", "is_read", "created_at") VALUES ('61a99bad-c145-4840-b33d-8f0dfc2444ee', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'New Comment on Task', 'Bob Jackson (1) commented on task ''Implement Baseline Model Pipeline''', 'TASK_COMMENT', '/projects/042389eb-2ac0-4c55-bfc0-e5098bc95a8c/tasks', FALSE, '2026-10-09T12:42:52.130463') ON CONFLICT DO NOTHING;

-- Table: project_events (5 rows)
INSERT INTO "project_events" ("id", "project_id", "actor_id", "event_type", "description", "metadata_json", "created_at") VALUES ('545dc770-dba4-4816-ad77-e183b3d3fd4c', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'PROJECT_CREATED', 'Project instantiated upon proposal approval by Dr. Alan Smith.', '{}', '2026-10-09T05:48:03.431258') ON CONFLICT DO NOTHING;
INSERT INTO "project_events" ("id", "project_id", "actor_id", "event_type", "description", "metadata_json", "created_at") VALUES ('08deb909-0b42-482c-802f-2294700933ba', '21e96773-86be-487e-9c6b-9a93ae158ca3', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'PROJECT_CREATED', 'Project instantiated upon proposal approval by Dr. Brenda Jones.', '{}', '2026-10-09T05:48:06.045283') ON CONFLICT DO NOTHING;
INSERT INTO "project_events" ("id", "project_id", "actor_id", "event_type", "description", "metadata_json", "created_at") VALUES ('0e35ef18-3d6f-41e4-b108-e8f75791a4ec', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'PROJECT_CREATED', 'Project instantiated upon proposal approval by Dr. Carlos Garcia.', '{}', '2026-10-09T05:48:07.433318') ON CONFLICT DO NOTHING;
INSERT INTO "project_events" ("id", "project_id", "actor_id", "event_type", "description", "metadata_json", "created_at") VALUES ('83ad5d11-71bd-41eb-bc90-54b09b17ba3b', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'PROJECT_CREATED', 'Project instantiated upon proposal approval by Dr. Diane Miller.', '{}', '2026-10-09T05:48:08.781529') ON CONFLICT DO NOTHING;
INSERT INTO "project_events" ("id", "project_id", "actor_id", "event_type", "description", "metadata_json", "created_at") VALUES ('f5ed70d2-45e7-402e-a1f0-7a7b9f35adbd', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'PROJECT_CREATED', 'Project instantiated upon proposal approval by Dr. Eric Zhao.', '{}', '2026-10-09T05:48:10.126665') ON CONFLICT DO NOTHING;

-- Table: project_groups (5 rows)
INSERT INTO "project_groups" ("id", "project_id", "name", "leader_id", "created_at") VALUES ('ff5959ba-b9c9-4c30-ad6b-91b1efb3c93d', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'AI Medical Diagnosis Support Engine Research Team', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '2026-10-09T05:48:03.572859') ON CONFLICT DO NOTHING;
INSERT INTO "project_groups" ("id", "project_id", "name", "leader_id", "created_at") VALUES ('63930187-15fa-4451-ade4-a87838ba0c3c', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'Autonomous Micro-Grid Power Balancer Research Team', '494ef6fd-1d66-4c00-bbfd-1031451c3467', '2026-10-09T05:48:06.126057') ON CONFLICT DO NOTHING;
INSERT INTO "project_groups" ("id", "project_id", "name", "leader_id", "created_at") VALUES ('163ae6c0-9629-40c9-ab9d-50b790ae2c00', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'Zero-Knowledge Academic Credential Ledger Research Team', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', '2026-10-09T05:48:07.503683') ON CONFLICT DO NOTHING;
INSERT INTO "project_groups" ("id", "project_id", "name", "leader_id", "created_at") VALUES ('e1e473a3-acde-447b-8db8-eacd54645396', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'Adaptive Pedagogical Tutor for Neurodivergent Learners Research Team', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', '2026-10-09T05:48:08.852166') ON CONFLICT DO NOTHING;
INSERT INTO "project_groups" ("id", "project_id", "name", "leader_id", "created_at") VALUES ('7e58be20-176b-4571-b2d2-903b090788d6', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'High-Throughput Distributed Graph Query Optimizer Research Team', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', '2026-10-09T05:48:10.195447') ON CONFLICT DO NOTHING;

-- Table: project_members (15 rows)
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('72f10381-b364-46b2-ad56-78b8b096f994', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'LEADER', '2026-10-09T05:48:03.716328') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('19745e96-7811-4fcb-975d-9d2e7656ef0a', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'SUPERVISOR', '2026-10-09T05:48:03.716345') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('b5260e59-38e7-4207-81f0-ff85dae398b5', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'MEMBER', '2026-10-09T05:48:03.716354') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('12f241d4-2687-4db3-acf0-a28969f06319', '21e96773-86be-487e-9c6b-9a93ae158ca3', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'LEADER', '2026-10-09T05:48:06.194834') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('389183d4-80a7-4b50-bcfc-ab23ce29bfbd', '21e96773-86be-487e-9c6b-9a93ae158ca3', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'SUPERVISOR', '2026-10-09T05:48:06.194846') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('614fb73a-b5f8-4178-a8fd-96e071295227', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'MEMBER', '2026-10-09T05:48:06.194852') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('ce5e1daa-e461-4444-9955-ca7abb6d8790', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'LEADER', '2026-10-09T05:48:07.574152') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('cda69784-ac8d-4564-b0c7-1747bc88508d', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'SUPERVISOR', '2026-10-09T05:48:07.574170') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('7ea0a8c9-0828-4e90-8886-c8b3d417ede7', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'MEMBER', '2026-10-09T05:48:07.574177') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('8d5bc256-4ec5-4e41-9348-0975e89b9d3f', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'LEADER', '2026-10-09T05:48:08.920689') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('6e2b8ff6-5d1b-4862-bb30-068177bd48cd', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'SUPERVISOR', '2026-10-09T05:48:08.920700') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('aabaabb5-4977-4325-b8de-3cafb3df640d', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'MEMBER', '2026-10-09T05:48:08.920706') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('a3b505ae-7da0-4052-a1e2-953896d1b5cc', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'LEADER', '2026-10-09T05:48:10.266028') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('1632c097-89fe-4667-a1cc-0a9925ecacd1', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'SUPERVISOR', '2026-10-09T05:48:10.266046') ON CONFLICT DO NOTHING;
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at") VALUES ('e1c57e1b-6ab4-4512-9564-012c6623c221', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', 'MEMBER', '2026-10-09T05:48:10.266056') ON CONFLICT DO NOTHING;

-- Table: weekly_updates (5 rows)
INSERT INTO "weekly_updates" ("id", "project_id", "submitted_by_id", "week_number", "completed_work", "current_work", "problems", "blockers", "next_week_plan", "evidence", "notes", "status", "created_at", "updated_at") VALUES ('aee62a45-f8ea-4011-bb56-df60ff953eb8', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 1, 'Finished requirements document, set up git monorepo, drafted database schema.', 'Constructing baseline data pipeline and benchmark dataset partition.', 'Slight delay acquiring GPU server access from department IT.', 'None currently; IT provisioned access yesterday.', 'Complete baseline benchmark and begin model architecture refinement.', 'Git commit hash abc1234; uploaded architecture.pdf to Documents.', NULL, 'APPROVED', '2026-10-09T05:48:04.586677', '2026-10-09T05:48:04.586684') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_updates" ("id", "project_id", "submitted_by_id", "week_number", "completed_work", "current_work", "problems", "blockers", "next_week_plan", "evidence", "notes", "status", "created_at", "updated_at") VALUES ('499d1ba3-073f-43fb-9134-5d14e807b247', '21e96773-86be-487e-9c6b-9a93ae158ca3', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 1, 'Finished requirements document, set up git monorepo, drafted database schema.', 'Constructing baseline data pipeline and benchmark dataset partition.', 'Slight delay acquiring GPU server access from department IT.', 'None currently; IT provisioned access yesterday.', 'Complete baseline benchmark and begin model architecture refinement.', 'Git commit hash abc1234; uploaded architecture.pdf to Documents.', NULL, 'APPROVED', '2026-10-09T05:48:06.648147', '2026-10-09T05:48:06.648154') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_updates" ("id", "project_id", "submitted_by_id", "week_number", "completed_work", "current_work", "problems", "blockers", "next_week_plan", "evidence", "notes", "status", "created_at", "updated_at") VALUES ('1daa732f-b56d-4030-a189-e29637fa49a0', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 1, 'Finished requirements document, set up git monorepo, drafted database schema.', 'Constructing baseline data pipeline and benchmark dataset partition.', 'Slight delay acquiring GPU server access from department IT.', 'None currently; IT provisioned access yesterday.', 'Complete baseline benchmark and begin model architecture refinement.', 'Git commit hash abc1234; uploaded architecture.pdf to Documents.', NULL, 'APPROVED', '2026-10-09T05:48:08.001839', '2026-10-09T05:48:08.001845') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_updates" ("id", "project_id", "submitted_by_id", "week_number", "completed_work", "current_work", "problems", "blockers", "next_week_plan", "evidence", "notes", "status", "created_at", "updated_at") VALUES ('05070b37-1693-4e70-9cdf-896d59788733', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 1, 'Finished requirements document, set up git monorepo, drafted database schema.', 'Constructing baseline data pipeline and benchmark dataset partition.', 'Slight delay acquiring GPU server access from department IT.', 'None currently; IT provisioned access yesterday.', 'Complete baseline benchmark and begin model architecture refinement.', 'Git commit hash abc1234; uploaded architecture.pdf to Documents.', NULL, 'APPROVED', '2026-10-09T05:48:09.347478', '2026-10-09T05:48:09.347484') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_updates" ("id", "project_id", "submitted_by_id", "week_number", "completed_work", "current_work", "problems", "blockers", "next_week_plan", "evidence", "notes", "status", "created_at", "updated_at") VALUES ('403bb3e9-376d-41e1-913f-3059d600ce2a', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 1, 'Finished requirements document, set up git monorepo, drafted database schema.', 'Constructing baseline data pipeline and benchmark dataset partition.', 'Slight delay acquiring GPU server access from department IT.', 'None currently; IT provisioned access yesterday.', 'Complete baseline benchmark and begin model architecture refinement.', 'Git commit hash abc1234; uploaded architecture.pdf to Documents.', NULL, 'APPROVED', '2026-10-09T05:48:10.692195', '2026-10-09T05:48:10.692201') ON CONFLICT DO NOTHING;

-- Table: action_items (5 rows)
INSERT INTO "action_items" ("id", "meeting_id", "assigned_to_id", "description", "is_completed", "due_date") VALUES ('6af48ea5-534b-4c06-96d5-00c0a5416986', 'd2e60fe4-0a7d-4b79-8cd6-a236b04c0102', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'Prepare 5-slide deck summarizing model loss curves.', FALSE, '2026-10-12') ON CONFLICT DO NOTHING;
INSERT INTO "action_items" ("id", "meeting_id", "assigned_to_id", "description", "is_completed", "due_date") VALUES ('58d7688f-01ab-4a24-8cc8-cc2499b6d7ff', 'ffc20847-0f81-4cb5-91a9-2b4ac2d77f32', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'Prepare 5-slide deck summarizing model loss curves.', FALSE, '2026-10-12') ON CONFLICT DO NOTHING;
INSERT INTO "action_items" ("id", "meeting_id", "assigned_to_id", "description", "is_completed", "due_date") VALUES ('b85560b4-d64d-4ce2-bf2c-2e6ac4fdfcfe', '7d06723e-59bd-411d-bff7-7b691be2a177', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'Prepare 5-slide deck summarizing model loss curves.', FALSE, '2026-10-12') ON CONFLICT DO NOTHING;
INSERT INTO "action_items" ("id", "meeting_id", "assigned_to_id", "description", "is_completed", "due_date") VALUES ('4290c2d1-4a10-4ee8-a42e-8cde9610ffc2', 'fe6c9939-d674-41d8-9d54-16968a0d50d5', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'Prepare 5-slide deck summarizing model loss curves.', FALSE, '2026-10-12') ON CONFLICT DO NOTHING;
INSERT INTO "action_items" ("id", "meeting_id", "assigned_to_id", "description", "is_completed", "due_date") VALUES ('30ba729c-3363-4126-a6c0-8bb65bd51a61', '89d4e32d-bf23-4ffc-b7a3-e6966bcc7921', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'Prepare 5-slide deck summarizing model loss curves.', FALSE, '2026-10-12') ON CONFLICT DO NOTHING;

-- Table: conversation_members (15 rows)
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('879d7a6c-d845-4025-ab03-7cc607421add', '3c3351cf-9ec9-429e-9442-df01ac55f7e0', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '2026-10-09T05:48:03.862012') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('f9963172-45c4-48c5-8faa-a99bac08b5f5', '3c3351cf-9ec9-429e-9442-df01ac55f7e0', 'ca311501-4960-41b9-a2ef-6dbee546e996', '2026-10-09T05:48:03.862024') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('ce54fccf-a2c0-4737-b54b-39758f84d9b1', '3c3351cf-9ec9-429e-9442-df01ac55f7e0', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', '2026-10-09T05:48:03.862030') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('439d82e0-e52b-4995-8167-eeef86a3a8ec', 'a4015920-772a-4877-a4fa-03ba08d23ee1', '494ef6fd-1d66-4c00-bbfd-1031451c3467', '2026-10-09T05:48:06.268453') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('676440e4-e9bd-43f5-b001-6bfd0f187973', 'a4015920-772a-4877-a4fa-03ba08d23ee1', '7f37828c-360d-4330-a6bf-9884e33c8ed6', '2026-10-09T05:48:06.268464') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('211ea676-8253-4505-810e-6282f1d9e0b8', 'a4015920-772a-4877-a4fa-03ba08d23ee1', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', '2026-10-09T05:48:06.268470') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('1aa5a748-5e90-42bf-be38-f05b9a9ee55f', 'b49684f6-0b47-45eb-b953-d4a8f6bb3698', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', '2026-10-09T05:48:07.645610') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('54880e08-d3fe-48c6-b7fb-7923bc1d67c6', 'b49684f6-0b47-45eb-b953-d4a8f6bb3698', 'e8926dcf-a163-4073-b335-9f555d60f8ab', '2026-10-09T05:48:07.645620') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('29c14cf7-0f80-496d-9cbc-9931e53336df', 'b49684f6-0b47-45eb-b953-d4a8f6bb3698', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', '2026-10-09T05:48:07.645626') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('6934ef06-0f16-4eab-9097-6359d04a26b8', 'cc9d20b3-bf9c-4aaa-a2bc-11106d438a3f', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', '2026-10-09T05:48:08.993813') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('fd8ec4d2-cecd-416a-9e7c-a2782d5d331f', 'cc9d20b3-bf9c-4aaa-a2bc-11106d438a3f', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', '2026-10-09T05:48:08.993823') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('8af0a3bf-4561-4e16-b4a1-bac6fc032edf', 'cc9d20b3-bf9c-4aaa-a2bc-11106d438a3f', '62b400b6-b166-4360-a74d-f5e1d2f118e7', '2026-10-09T05:48:08.993829') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('ec55bf34-985d-48ca-ae70-d4db3a09c611', '767a0c12-d2f3-4e09-bf16-fea059fff217', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', '2026-10-09T05:48:10.337695') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('7d709e35-57c4-4da6-87b9-385cbd74b8b9', '767a0c12-d2f3-4e09-bf16-fea059fff217', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', '2026-10-09T05:48:10.337705') ON CONFLICT DO NOTHING;
INSERT INTO "conversation_members" ("id", "conversation_id", "user_id", "joined_at") VALUES ('7ab8e208-68aa-419c-b9ab-ebbe8ad8b413', '767a0c12-d2f3-4e09-bf16-fea059fff217', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', '2026-10-09T05:48:10.337710') ON CONFLICT DO NOTHING;

-- Table: document_chunks (5 rows)
INSERT INTO "document_chunks" ("id", "document_id", "project_id", "chunk_index", "content", "token_count", "created_at") VALUES ('17c110c7-eeed-46e9-9d56-d53af815de8f', '2433d05c-519a-4ac1-b29a-8d040955c38f', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 0, 'Requirements specification for AI Medical Diagnosis Support Engine. The core objective is Diagnostic precision model achieving >94% F1-score on pulmonary nodules.. Key technologies utilized include: PyTorch, FastAPI, React, PostgreSQL. Deliverables include full test coverage, latency under 50ms, and automated CI/CD pipeline.', 41, '2026-10-09T05:48:05.170399') ON CONFLICT DO NOTHING;
INSERT INTO "document_chunks" ("id", "document_id", "project_id", "chunk_index", "content", "token_count", "created_at") VALUES ('c52a7a9b-5f81-4feb-808f-2bd2010c8398', '035698b3-24b1-4ab0-b898-4b6456b4abf8', '21e96773-86be-487e-9c6b-9a93ae158ca3', 0, 'Requirements specification for Autonomous Micro-Grid Power Balancer. The core objective is 18% reduction in grid storage degradation and automated balancing.. Key technologies utilized include: C++, Python, MQTT, TimescaleDB. Deliverables include full test coverage, latency under 50ms, and automated CI/CD pipeline.', 40, '2026-10-09T05:48:06.939787') ON CONFLICT DO NOTHING;
INSERT INTO "document_chunks" ("id", "document_id", "project_id", "chunk_index", "content", "token_count", "created_at") VALUES ('dc9e3cc2-bc6a-40e8-be87-48db18bcbaf8', '8942713c-1111-42cb-88a4-4d625bac34b5', 'bd23d1c1-8d80-4c92-9974-7758040610c2', 0, 'Requirements specification for Zero-Knowledge Academic Credential Ledger. The core objective is Cryptographic instant verification of degree transcripts with zero PII disclosure.. Key technologies utilized include: Circom, Solidity, TypeScript, Next.js. Deliverables include full test coverage, latency under 50ms, and automated CI/CD pipeline.', 41, '2026-10-09T05:48:08.288354') ON CONFLICT DO NOTHING;
INSERT INTO "document_chunks" ("id", "document_id", "project_id", "chunk_index", "content", "token_count", "created_at") VALUES ('7393a1a9-62a7-4273-93a5-e9f65ad2d632', 'b155874c-1260-48c6-88df-8609c35530f7', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 0, 'Requirements specification for Adaptive Pedagogical Tutor for Neurodivergent Learners. The core objective is Statistically significant retention improvement in focus study groups.. Key technologies utilized include: React, FastAPI, scikit-learn, TailwindCSS. Deliverables include full test coverage, latency under 50ms, and automated CI/CD pipeline.', 41, '2026-10-09T05:48:09.633349') ON CONFLICT DO NOTHING;
INSERT INTO "document_chunks" ("id", "document_id", "project_id", "chunk_index", "content", "token_count", "created_at") VALUES ('d43639a7-0af0-4ead-a3ae-d720aeba49b9', '10935719-d74f-4600-9fb1-b3b2ac87f3ce', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', 0, 'Requirements specification for High-Throughput Distributed Graph Query Optimizer. The core objective is 5x latency reduction over conventional Neo4j graph deployments.. Key technologies utilized include: Rust, Python, gRPC, RocksDB. Deliverables include full test coverage, latency under 50ms, and automated CI/CD pipeline.', 40, '2026-10-09T05:48:11.016407') ON CONFLICT DO NOTHING;

-- Table: meeting_participants (15 rows)
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('c1a0479e-8187-4527-9fe9-8bc522e8bb8a', 'd2e60fe4-0a7d-4b79-8cd6-a236b04c0102', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('466e37ab-f6ff-4c76-858f-4448940f6caa', 'd2e60fe4-0a7d-4b79-8cd6-a236b04c0102', 'ca311501-4960-41b9-a2ef-6dbee546e996', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('5fa56310-67e6-464e-913e-04e4d0b1f62d', 'd2e60fe4-0a7d-4b79-8cd6-a236b04c0102', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('c9fdb42a-a760-421f-850e-383ea61c0722', 'ffc20847-0f81-4cb5-91a9-2b4ac2d77f32', '494ef6fd-1d66-4c00-bbfd-1031451c3467', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('6c5adcda-4911-4fa9-ba8b-a4af47fdc3c0', 'ffc20847-0f81-4cb5-91a9-2b4ac2d77f32', '7f37828c-360d-4330-a6bf-9884e33c8ed6', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('1f2ae08d-508a-41d0-b8a6-8d0efa5f927b', 'ffc20847-0f81-4cb5-91a9-2b4ac2d77f32', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('9f2d7bae-ce3a-4fa7-8b9a-b0479240b9d0', '7d06723e-59bd-411d-bff7-7b691be2a177', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('8232601f-792b-49d9-bf0e-6f1ab4d7c883', '7d06723e-59bd-411d-bff7-7b691be2a177', 'e8926dcf-a163-4073-b335-9f555d60f8ab', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('86d4dc5b-789f-4346-83d5-74e07e0da969', '7d06723e-59bd-411d-bff7-7b691be2a177', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('1b5dd913-7da1-48a6-81c8-8b18f534f4a6', 'fe6c9939-d674-41d8-9d54-16968a0d50d5', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('3df70b2c-9523-4d1f-bbc9-ae7dbe818576', 'fe6c9939-d674-41d8-9d54-16968a0d50d5', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('847bb927-c181-4ba9-bdfc-3a8e7154cfa6', 'fe6c9939-d674-41d8-9d54-16968a0d50d5', '62b400b6-b166-4360-a74d-f5e1d2f118e7', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('e67411d9-77d0-41ba-be5f-fa769a78776b', '89d4e32d-bf23-4ffc-b7a3-e6966bcc7921', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('39c3fcd9-e00e-446b-a4a4-0cb0b5f9c91c', '89d4e32d-bf23-4ffc-b7a3-e6966bcc7921', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', FALSE) ON CONFLICT DO NOTHING;
INSERT INTO "meeting_participants" ("id", "meeting_id", "user_id", "attended") VALUES ('c6a43a4c-47dc-4259-880b-6ddd6491d742', '89d4e32d-bf23-4ffc-b7a3-e6966bcc7921', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', FALSE) ON CONFLICT DO NOTHING;

-- Table: messages (10 rows)
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('ded66fa8-f69d-4228-b6ec-efeecb15cc2e', '3c3351cf-9ec9-429e-9442-df01ac55f7e0', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'Welcome team! Let''s schedule our bi-weekly progress review every Tuesday. Please draft your initial system architecture.', FALSE, '2026-10-09T05:48:04.010256') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('97b4f8ef-b7ec-4bdd-85ed-aec66adf2218', '3c3351cf-9ec9-429e-9442-df01ac55f7e0', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'Thank you Professor Dr. Alan Smith! We have outlined the milestone schedule and uploaded our requirements document.', FALSE, '2026-10-09T05:48:04.010268') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('7b842187-22ea-4b5c-a791-08ebdd0ddfb5', 'a4015920-772a-4877-a4fa-03ba08d23ee1', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'Welcome team! Let''s schedule our bi-weekly progress review every Tuesday. Please draft your initial system architecture.', FALSE, '2026-10-09T05:48:06.337975') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('d6586717-3f4a-437d-a336-6a3c2a9bd227', 'a4015920-772a-4877-a4fa-03ba08d23ee1', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'Thank you Professor Dr. Brenda Jones! We have outlined the milestone schedule and uploaded our requirements document.', FALSE, '2026-10-09T05:48:06.337993') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('51f4358a-1ff6-45c6-96be-e36655c3eb0d', 'b49684f6-0b47-45eb-b953-d4a8f6bb3698', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'Welcome team! Let''s schedule our bi-weekly progress review every Tuesday. Please draft your initial system architecture.', FALSE, '2026-10-09T05:48:07.714379') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('78a83b02-845d-4b21-bea2-12f328e73c68', 'b49684f6-0b47-45eb-b953-d4a8f6bb3698', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'Thank you Professor Dr. Carlos Garcia! We have outlined the milestone schedule and uploaded our requirements document.', FALSE, '2026-10-09T05:48:07.714392') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('03a35afe-ba43-400c-8869-17acf4bd9e58', 'cc9d20b3-bf9c-4aaa-a2bc-11106d438a3f', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'Welcome team! Let''s schedule our bi-weekly progress review every Tuesday. Please draft your initial system architecture.', FALSE, '2026-10-09T05:48:09.065463') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('8edc393f-c69d-4d09-b17d-0298abe05993', 'cc9d20b3-bf9c-4aaa-a2bc-11106d438a3f', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'Thank you Professor Dr. Diane Miller! We have outlined the milestone schedule and uploaded our requirements document.', FALSE, '2026-10-09T05:48:09.065474') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('0ffb42f2-cb71-4244-899a-4db4278a79a9', '767a0c12-d2f3-4e09-bf16-fea059fff217', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'Welcome team! Let''s schedule our bi-weekly progress review every Tuesday. Please draft your initial system architecture.', FALSE, '2026-10-09T05:48:10.409499') ON CONFLICT DO NOTHING;
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "content", "is_edited", "created_at") VALUES ('e334c532-5a8e-4513-a131-d38d1e6f184f', '767a0c12-d2f3-4e09-bf16-fea059fff217', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'Thank you Professor Dr. Eric Zhao! We have outlined the milestone schedule and uploaded our requirements document.', FALSE, '2026-10-09T05:48:10.409510') ON CONFLICT DO NOTHING;

-- Table: tasks (15 rows)
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('38e6dcb0-be75-4afc-a44d-c1d156b95db2', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', '448056c0-eebe-4ea1-ad1d-885640ebc85e', 'Draft Technical Requirements Document', 'Specify functional inputs, throughput requirements, and hardware constraints.', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'HIGH', 'COMPLETED', '2026-09-19', '2026-09-27', '2026-09-27', 15.0, 14.0, '2026-10-09T05:48:04.296967', '2026-10-09T05:48:04.296974') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('a810a37a-24b4-4a8a-8eb7-252833bf819a', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'f4d60623-ac0a-4e30-b184-a9c661bf97cc', 'Draft Technical Requirements Document', 'Specify functional inputs, throughput requirements, and hardware constraints.', '494ef6fd-1d66-4c00-bbfd-1031451c3467', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'HIGH', 'COMPLETED', '2026-09-19', '2026-09-27', '2026-09-27', 15.0, 14.0, '2026-10-09T05:48:06.498549', '2026-10-09T05:48:06.498556') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('033e0393-057f-48bb-a76d-7f0b09a5aaf7', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'adabb322-15fc-4a85-b923-bda01beb189c', 'Implement Baseline Model Pipeline', 'Write data preprocessing script and baseline validation harness.', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'CRITICAL', 'IN_PROGRESS', '2026-10-04', '2026-10-19', NULL, 30.0, 18.0, '2026-10-09T05:48:06.498566', '2026-10-09T05:48:06.498568') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('70e152eb-91ca-45e7-b0e6-f2fa81ba81ca', '21e96773-86be-487e-9c6b-9a93ae158ca3', 'adabb322-15fc-4a85-b923-bda01beb189c', 'API Gateway Integration & Unit Tests', 'Setup FastAPI endpoints and automated schema validation tests.', '494ef6fd-1d66-4c00-bbfd-1031451c3467', '494ef6fd-1d66-4c00-bbfd-1031451c3467', 'MEDIUM', 'TODO', '2026-10-09', '2026-10-24', NULL, 20.0, 0.0, '2026-10-09T05:48:06.498576', '2026-10-09T05:48:06.498578') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('32ada810-5f7b-4425-af24-3f2ca947b299', 'bd23d1c1-8d80-4c92-9974-7758040610c2', '88ec5e4f-73b0-4e31-94d5-24d781892210', 'Draft Technical Requirements Document', 'Specify functional inputs, throughput requirements, and hardware constraints.', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'HIGH', 'COMPLETED', '2026-09-19', '2026-09-27', '2026-09-27', 15.0, 14.0, '2026-10-09T05:48:07.858370', '2026-10-09T05:48:07.858377') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('a22562d9-011d-4b83-8475-a50a4b0a556f', 'bd23d1c1-8d80-4c92-9974-7758040610c2', '95b98bc6-6428-481e-93a0-d76a02e1f25e', 'Implement Baseline Model Pipeline', 'Write data preprocessing script and baseline validation harness.', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'CRITICAL', 'IN_PROGRESS', '2026-10-04', '2026-10-19', NULL, 30.0, 18.0, '2026-10-09T05:48:07.858384', '2026-10-09T05:48:07.858385') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('bf044e38-4a74-4696-80f2-43766eb721c4', 'bd23d1c1-8d80-4c92-9974-7758040610c2', '95b98bc6-6428-481e-93a0-d76a02e1f25e', 'API Gateway Integration & Unit Tests', 'Setup FastAPI endpoints and automated schema validation tests.', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'ecb09f9b-dc56-4537-925c-ce2b2f5072d5', 'MEDIUM', 'TODO', '2026-10-09', '2026-10-24', NULL, 20.0, 0.0, '2026-10-09T05:48:07.858390', '2026-10-09T05:48:07.858391') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('cd2ed694-c026-486b-a127-5a60fce79280', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', 'a0a9351e-576c-4125-b886-59692a07be9d', 'Draft Technical Requirements Document', 'Specify functional inputs, throughput requirements, and hardware constraints.', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'HIGH', 'COMPLETED', '2026-09-19', '2026-09-27', '2026-09-27', 15.0, 14.0, '2026-10-09T05:48:09.205034', '2026-10-09T05:48:09.205039') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('bb7811ab-51ad-456b-b305-331f01c83f61', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', '8b137a44-ba03-41d5-90f1-060cf26464c2', 'Implement Baseline Model Pipeline', 'Write data preprocessing script and baseline validation harness.', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'CRITICAL', 'IN_PROGRESS', '2026-10-04', '2026-10-19', NULL, 30.0, 18.0, '2026-10-09T05:48:09.205046', '2026-10-09T05:48:09.205048') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('cebf5cca-9ae7-4c3f-b641-14c300199f88', '2968176a-ea70-41ee-961f-2c8b3a33d6ed', '8b137a44-ba03-41d5-90f1-060cf26464c2', 'API Gateway Integration & Unit Tests', 'Setup FastAPI endpoints and automated schema validation tests.', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', '17dc7ee9-a6f2-4550-8f49-07bd3175299f', 'MEDIUM', 'TODO', '2026-10-09', '2026-10-24', NULL, 20.0, 0.0, '2026-10-09T05:48:09.205053', '2026-10-09T05:48:09.205055') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('38279df3-4e90-49ca-84bd-5179e4cfe46b', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', '108e3a9d-81db-442f-931f-55f9a6b28ec1', 'Draft Technical Requirements Document', 'Specify functional inputs, throughput requirements, and hardware constraints.', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'HIGH', 'COMPLETED', '2026-09-19', '2026-09-27', '2026-09-27', 15.0, 14.0, '2026-10-09T05:48:10.548506', '2026-10-09T05:48:10.548512') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('834fbc47-acbe-4efb-a1ab-99ef2d5e401b', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', '812777ba-d762-4471-8e1b-b1fdb50284b1', 'Implement Baseline Model Pipeline', 'Write data preprocessing script and baseline validation harness.', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', 'CRITICAL', 'IN_PROGRESS', '2026-10-04', '2026-10-19', NULL, 30.0, 18.0, '2026-10-09T05:48:10.548522', '2026-10-09T05:48:10.548524') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('91a3bb9b-afef-4594-98c0-e7b19a7241cb', 'fbbc78bf-90ff-47b0-b64c-3b9b42f0e27b', '812777ba-d762-4471-8e1b-b1fdb50284b1', 'API Gateway Integration & Unit Tests', 'Setup FastAPI endpoints and automated schema validation tests.', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'a5c997bc-b64b-44f2-927e-d344cb35e5d9', 'MEDIUM', 'TODO', '2026-10-09', '2026-10-24', NULL, 20.0, 0.0, '2026-10-09T05:48:10.548532', '2026-10-09T05:48:10.548534') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('4d4639cc-b83b-4ffc-9f66-a2824b77cb8d', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'f6b9206a-f3c6-4c76-b098-0211a6b711f5', 'API Gateway Integration & Unit Tests', 'Setup FastAPI endpoints and automated schema validation tests.', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'MEDIUM', 'IN_PROGRESS', '2026-10-09', '2026-10-24', NULL, 20.0, 0.0, '2026-10-09T05:48:04.296998', '2026-10-09T12:41:59.377993') ON CONFLICT DO NOTHING;
INSERT INTO "tasks" ("id", "project_id", "milestone_id", "title", "description", "creator_id", "assigned_user_id", "priority", "status", "start_date", "due_date", "completion_date", "estimated_hours", "actual_hours", "created_at", "updated_at") VALUES ('717fffea-588f-4ab0-9592-c1a4c151faf7', '042389eb-2ac0-4c55-bfc0-e5098bc95a8c', 'f6b9206a-f3c6-4c76-b098-0211a6b711f5', 'Implement Baseline Model Pipeline', 'Write data preprocessing script and baseline validation harness.', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'CRITICAL', 'COMPLETED', '2026-10-04', '2026-10-19', '2026-10-09', 30.0, 18.0, '2026-10-09T05:48:04.296986', '2026-10-09T12:42:44.946291') ON CONFLICT DO NOTHING;

-- Table: weekly_update_comments (5 rows)
INSERT INTO "weekly_update_comments" ("id", "weekly_update_id", "user_id", "comment", "created_at") VALUES ('65c5476f-dec9-4cdc-92d2-50a2c0047a8b', 'aee62a45-f8ea-4011-bb56-df60ff953eb8', 'ca311501-4960-41b9-a2ef-6dbee546e996', 'Solid start team. Keep an eye on GPU memory consumption during batch training.', '2026-10-09T05:48:04.879850') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_update_comments" ("id", "weekly_update_id", "user_id", "comment", "created_at") VALUES ('9145db32-80fc-49db-a725-5eb18c8f8301', '499d1ba3-073f-43fb-9134-5d14e807b247', '7f37828c-360d-4330-a6bf-9884e33c8ed6', 'Solid start team. Keep an eye on GPU memory consumption during batch training.', '2026-10-09T05:48:06.798730') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_update_comments" ("id", "weekly_update_id", "user_id", "comment", "created_at") VALUES ('76dfd7ea-4523-4ca0-a78f-8fef6b365c89', '1daa732f-b56d-4030-a189-e29637fa49a0', 'e8926dcf-a163-4073-b335-9f555d60f8ab', 'Solid start team. Keep an eye on GPU memory consumption during batch training.', '2026-10-09T05:48:08.147344') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_update_comments" ("id", "weekly_update_id", "user_id", "comment", "created_at") VALUES ('e86618c9-16c7-409d-9166-1ae52bed5c37', '05070b37-1693-4e70-9cdf-896d59788733', 'c667a1d0-edfb-47ce-8a85-7a68dd10d87a', 'Solid start team. Keep an eye on GPU memory consumption during batch training.', '2026-10-09T05:48:09.494610') ON CONFLICT DO NOTHING;
INSERT INTO "weekly_update_comments" ("id", "weekly_update_id", "user_id", "comment", "created_at") VALUES ('7e9ce1c4-f429-4bd1-82dc-81b0dc52aae3', '403bb3e9-376d-41e1-913f-3059d600ce2a', 'f87883f3-9a15-4a2d-8da8-0cca7a27e996', 'Solid start team. Keep an eye on GPU memory consumption during batch training.', '2026-10-09T05:48:10.858823') ON CONFLICT DO NOTHING;

-- Table: task_comments (6 rows)
INSERT INTO "task_comments" ("id", "task_id", "user_id", "content", "created_at") VALUES ('da1bfe3e-e1bd-43ac-984b-8f1b84fdd5ef', '717fffea-588f-4ab0-9592-c1a4c151faf7', 'a8583d3b-35d5-4c41-aa06-e1bef8f5fe10', 'Baseline validation loss is converging at 0.18 after 50 epochs on benchmark dataset.', '2026-10-09T05:48:04.444370') ON CONFLICT DO NOTHING;
INSERT INTO "task_comments" ("id", "task_id", "user_id", "content", "created_at") VALUES ('720c1c38-1233-42d4-925f-414de4259a08', '033e0393-057f-48bb-a76d-7f0b09a5aaf7', 'a276eb95-24c3-470b-a129-67f0d1a5dd87', 'Baseline validation loss is converging at 0.18 after 50 epochs on benchmark dataset.', '2026-10-09T05:48:06.578090') ON CONFLICT DO NOTHING;
INSERT INTO "task_comments" ("id", "task_id", "user_id", "content", "created_at") VALUES ('cfc759be-08bc-41df-96b6-acd3e06048a8', 'a22562d9-011d-4b83-8475-a50a4b0a556f', 'fa9e8b08-48a6-4aca-9087-e7b3e61410a6', 'Baseline validation loss is converging at 0.18 after 50 epochs on benchmark dataset.', '2026-10-09T05:48:07.930617') ON CONFLICT DO NOTHING;
INSERT INTO "task_comments" ("id", "task_id", "user_id", "content", "created_at") VALUES ('b0003f29-0085-4921-a129-4005f24f970b', 'bb7811ab-51ad-456b-b305-331f01c83f61', '62b400b6-b166-4360-a74d-f5e1d2f118e7', 'Baseline validation loss is converging at 0.18 after 50 epochs on benchmark dataset.', '2026-10-09T05:48:09.277446') ON CONFLICT DO NOTHING;
INSERT INTO "task_comments" ("id", "task_id", "user_id", "content", "created_at") VALUES ('2e52ed44-c217-46f8-9a30-c2391ffba32a', '834fbc47-acbe-4efb-a1ab-99ef2d5e401b', 'aca9f182-0529-4cdd-9685-c7aa216e22a6', 'Baseline validation loss is converging at 0.18 after 50 epochs on benchmark dataset.', '2026-10-09T05:48:10.621577') ON CONFLICT DO NOTHING;
INSERT INTO "task_comments" ("id", "task_id", "user_id", "content", "created_at") VALUES ('1f4bf3a7-4b89-413a-8eb1-000c47bc7956', '717fffea-588f-4ab0-9592-c1a4c151faf7', '7f2d1f06-1ecf-4f52-b29e-2c58e20e4d54', 'completed', '2026-10-09T12:42:52.274710') ON CONFLICT DO NOTHING;

-- Alembic Version Stamp
CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL, CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num));
INSERT INTO alembic_version (version_num) VALUES ('a1b2c3d4e5f6') ON CONFLICT DO NOTHING;
