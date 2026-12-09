import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { UserRole } from './types';

// Layouts
import { MainLayout } from './layouts/MainLayout';
import { ProjectLayout } from './layouts/ProjectLayout';

// Public Pages
import { LoginPage } from './pages/LoginPage';
import { StudentLoginPage } from './pages/StudentLoginPage';
import { TeacherLoginPage } from './pages/TeacherLoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

// Dashboards
import { StudentDashboard } from './pages/StudentDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

// Proposals & Catalogs
import { ProposalsPage } from './pages/ProposalsPage';
import { NewProposalPage } from './pages/NewProposalPage';
import { StudentInvitations } from './pages/StudentInvitations';
import { ProjectsCatalog } from './pages/ProjectsCatalog';

// Admin Directory & Audit
import { UsersDirectoryPage } from './pages/UsersDirectoryPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

// Profile & Error Handling
import ProfilePage from './pages/ProfilePage';
import { ErrorPage, ErrorBoundary } from './pages/ErrorPage';

// Project Workspace Views
import { ProjectOverview } from './pages/project/ProjectOverview';
import { ProjectTeam } from './pages/project/ProjectTeam';
import { ProjectTasks } from './pages/project/ProjectTasks';
import { ProjectMilestones } from './pages/project/ProjectMilestones';
import { ProjectUpdates } from './pages/project/ProjectUpdates';
import { ProjectDocuments } from './pages/project/ProjectDocuments';
import { ProjectChat } from './pages/project/ProjectChat';
import { ProjectMeetings } from './pages/project/ProjectMeetings';
import { ProjectAI } from './pages/project/ProjectAI';
import { ProjectReports } from './pages/project/ProjectReports';

// ──────────────────────────────────────────────────────────
// Route Guard
// ──────────────────────────────────────────────────────────
interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, role } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    if (location.pathname.startsWith('/teacher')) {
      return <Navigate to="/teacher/login" state={{ from: location }} replace />;
    }
    if (location.pathname.startsWith('/student')) {
      return <Navigate to="/student/login" state={{ from: location }} replace />;
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    if (role === 'STUDENT') return <Navigate to="/student/dashboard" replace />;
    if (role === 'TEACHER') return <Navigate to="/teacher/dashboard" replace />;
    if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
};

// ──────────────────────────────────────────────────────────
// Root Redirect
// ──────────────────────────────────────────────────────────
const RootRedirect: React.FC = () => {
  const { isAuthenticated, role } = useAuthStore();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (role === 'STUDENT') return <Navigate to="/student/dashboard" replace />;
  if (role === 'TEACHER') return <Navigate to="/teacher/dashboard" replace />;
  if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/login" replace />;
};

// ──────────────────────────────────────────────────────────
// App Root
// ──────────────────────────────────────────────────────────
export const App: React.FC = () => {
  const { isAuthenticated, fetchMe } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      fetchMe();
    }
  }, [isAuthenticated, fetchMe]);

  return (
    <ErrorBoundary>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/student/login" element={<StudentLoginPage />} />
        <Route path="/teacher/login" element={<TeacherLoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Authenticated Shell */}
        <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route index element={<RootRedirect />} />

          {/* Shared — all roles */}
          <Route path="profile" element={<ProfilePage />} />

          {/* Student */}
          <Route path="student/dashboard" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
          <Route path="student/proposals" element={<ProtectedRoute allowedRoles={['STUDENT']}><ProposalsPage /></ProtectedRoute>} />
          <Route path="student/proposals/new" element={<ProtectedRoute allowedRoles={['STUDENT']}><NewProposalPage /></ProtectedRoute>} />
          <Route path="student/invitations" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentInvitations /></ProtectedRoute>} />
          <Route path="student/projects" element={<ProtectedRoute allowedRoles={['STUDENT']}><ProjectsCatalog /></ProtectedRoute>} />

          {/* Teacher */}
          <Route path="teacher/dashboard" element={<ProtectedRoute allowedRoles={['TEACHER']}><TeacherDashboard /></ProtectedRoute>} />
          <Route path="teacher/proposals" element={<ProtectedRoute allowedRoles={['TEACHER']}><ProposalsPage /></ProtectedRoute>} />
          <Route path="teacher/projects" element={<ProtectedRoute allowedRoles={['TEACHER']}><ProjectsCatalog /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="admin/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><UsersDirectoryPage /></ProtectedRoute>} />
          <Route path="admin/audit" element={<ProtectedRoute allowedRoles={['ADMIN']}><AuditLogsPage /></ProtectedRoute>} />
          <Route path="admin/projects" element={<ProtectedRoute allowedRoles={['ADMIN']}><ProjectsCatalog /></ProtectedRoute>} />

          {/* Project Workspace */}
          <Route path="projects/:projectId" element={<ProjectLayout />}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<ProjectOverview />} />
            <Route path="team" element={<ProjectTeam />} />
            <Route path="tasks" element={<ProjectTasks />} />
            <Route path="milestones" element={<ProjectMilestones />} />
            <Route path="updates" element={<ProjectUpdates />} />
            <Route path="documents" element={<ProjectDocuments />} />
            <Route path="chat" element={<ProjectChat />} />
            <Route path="meetings" element={<ProjectMeetings />} />
            <Route path="ai" element={<ProjectAI />} />
            <Route path="reports" element={<ProjectReports />} />
          </Route>
        </Route>

        {/* 404 */}
        <Route
          path="*"
          element={
            <ErrorPage
              code={404}
              title="Page Not Found"
              message="The page you're looking for doesn't exist or has been moved."
            />
          }
        />
      </Routes>
    </ErrorBoundary>
  );
};
