export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface Role {
  id: string;
  name: UserRole;
  description?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
}

export interface AcademicYear {
  id: string;
  year_name: string;
  is_active: boolean;
}

export interface StudentProfile {
  student_id_number: string;
  department?: Department;
  academic_year?: AcademicYear;
}

export interface TeacherProfile {
  faculty_id_number: string;
  designation?: string;
  department?: Department;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  avatar_url?: string;
  role?: Role;
  student_profile?: StudentProfile;
  teacher_profile?: TeacherProfile;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user_id: string;
  role: UserRole;
  full_name: string;
  email: string;
}

export type ProposalStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'REVISION_REQUESTED'
  | 'WITHDRAWN';

export interface ProposalReview {
  id: string;
  decision: string;
  comments: string;
  reviewer?: User;
  created_at: string;
}

export interface ProposalHistory {
  id: string;
  action: string;
  previous_status?: string;
  new_status: string;
  actor?: User;
  created_at: string;
}

export interface Proposal {
  id: string;
  student_id: string;
  title: string;
  abstract: string;
  problem_statement: string;
  proposed_solution: string;
  objectives: string[];
  technologies: string[];
  expected_outcome: string;
  innovation?: string;
  estimated_duration?: string;
  required_resources?: string;
  category?: string;
  department_id?: string;
  preferred_teacher_id?: string;
  alternative_teacher_id?: string;
  status: ProposalStatus;
  student?: User;
  preferred_teacher?: User;
  alternative_teacher?: User;
  department?: Department;
  reviews?: ProposalReview[];
  history?: ProposalHistory[];
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  user_id: string;
  role: 'LEADER' | 'MEMBER' | 'SUPERVISOR';
  joined_at: string;
  user?: User;
}

export interface ProjectGroup {
  id: string;
  name: string;
  leader_id: string;
  leader?: User;
}

export interface ProjectInvitation {
  id: string;
  project_id: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  created_at: string;
  invited_by?: User;
  student?: User;
  project?: {
    id: string;
    title: string;
  };
}

export interface ProjectEvent {
  id: string;
  event_type: string;
  description: string;
  metadata_json?: Record<string, any>;
  created_at: string;
  actor?: User;
}

export interface ProjectHealth {
  overall_score: number;
  task_score: number;
  milestone_score: number;
  report_score: number;
  activity_score: number;
  overdue_tasks_count: number;
  total_tasks: number;
  completed_tasks: number;
  total_milestones: number;
  completed_milestones: number;
  submitted_reports_count: number;
}

export interface Project {
  id: string;
  proposal_id?: string;
  title: string;
  description: string;
  status: 'PLANNING' | 'ACTIVE' | 'SUBMITTED' | 'COMPLETED' | 'ARCHIVED';
  health_score: number;
  teacher_id: string;
  teacher?: User;
  department?: Department;
  academic_year?: AcademicYear;
  group?: ProjectGroup;
  members: ProjectMember[];
  created_at: string;
  updated_at: string;
}

export interface ProjectBroadcastResponse {
  success: boolean;
  message: string;
  notified_students_count: number;
  recipients: string[];
}


export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  planned_date: string;
  actual_completion_date?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
  progress: number;
  created_at: string;
  updated_at: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TaskComment {
  id: string;
  task_id: string;
  content: string;
  created_at: string;
  user?: User;
}

export interface Task {
  id: string;
  project_id: string;
  milestone_id?: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  start_date?: string;
  due_date?: string;
  completion_date?: string;
  estimated_hours: number;
  actual_hours: number;
  creator?: User;
  assigned_user?: User;
  milestone?: Milestone;
  comments: TaskComment[];
  created_at: string;
  updated_at: string;
}

export interface WeeklyUpdateComment {
  id: string;
  weekly_update_id: string;
  comment: string;
  created_at: string;
  user?: User;
}

export interface WeeklyUpdate {
  id: string;
  project_id: string;
  week_number: number;
  completed_work: string;
  current_work: string;
  problems?: string;
  blockers?: string;
  next_week_plan: string;
  evidence?: string;
  notes?: string;
  status: 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'CHANGES_REQUESTED';
  submitted_by?: User;
  comments: WeeklyUpdateComment[];
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  project_id: string;
  title: string;
  folder: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  version: number;
  is_latest: boolean;
  uploaded_by?: User;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  content: string;
  is_edited: boolean;
  created_at: string;
  sender?: User;
}

export interface Conversation {
  id: string;
  project_id?: string;
  type: string;
  title?: string;
  messages: Message[];
  created_at: string;
}

export interface Notification {
  id: string;
  project_id?: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface ActionItem {
  id: string;
  description: string;
  is_completed: boolean;
  due_date?: string;
  assigned_to?: User;
}

export interface MeetingNote {
  id: string;
  notes: string;
  created_at: string;
  author?: User;
}

export interface Meeting {
  id: string;
  project_id: string;
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  agenda?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  organizer?: User;
  notes: MeetingNote[];
  action_items: ActionItem[];
  created_at: string;
}

export interface AIChatSource {
  title: string;
  snippet: string;
  relevance_score?: number;
  document_id?: string;
}

export interface AIChatResponse {
  session_id: string;
  reply: string;
  sources: AIChatSource[];
  is_grounded: boolean;
  ai_available: boolean;
}

export interface AIInsight {
  id: string;
  project_id: string;
  category: string;
  summary: string;
  recommendations: string[];
  created_at: string;
}

export interface SystemStats {
  total_students: number;
  total_teachers: number;
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  departments_count: number;
}

export interface AuditLogResponse {
  id: string;
  user_id?: string;
  actor_name?: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details?: Record<string, any>;
  ip_address?: string;
  created_at: string;
}
