import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FolderGit2,
  Users,
  LogOut,
  PlusCircle,
  MailCheck,
  ShieldAlert,
  GraduationCap,
  Menu,
  X,
  Compass,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { NotificationDropdown } from '../components/NotificationDropdown';
import { GlobalAIBot } from '../components/GlobalAIBot';

export const MainLayout: React.FC = () => {
  const { user, role, logout } = useAuthStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getNavLinks = () => {
    if (role === 'STUDENT') {
      return [
        { label: 'Student Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
        { label: 'My Proposals', path: '/student/proposals', icon: FileText },
        { label: 'Submit Proposal', path: '/student/proposals/new', icon: PlusCircle },
        { label: 'Team Invitations', path: '/student/invitations', icon: MailCheck },
        { label: 'Projects Catalog', path: '/student/projects', icon: FolderGit2 },
      ];
    }
    if (role === 'TEACHER') {
      return [
        { label: 'Supervisor Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard },
        { label: 'Proposals to Review', path: '/teacher/proposals', icon: FileText },
        { label: 'Supervised Projects', path: '/teacher/projects', icon: FolderGit2 },
      ];
    }
    if (role === 'ADMIN') {
      return [
        { label: 'Admin Overview', path: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'User Directory', path: '/admin/users', icon: Users },
        { label: 'Audit Trail', path: '/admin/audit', icon: ShieldAlert },
        { label: 'All Projects', path: '/admin/projects', icon: FolderGit2 },
      ];
    }
    return [];
  };

  const navLinks = getNavLinks();

  return (
    <div className="flex h-screen bg-slate-900 text-slate-100 overflow-hidden">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 border-r border-slate-800 bg-slate-950 flex-shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 bg-brand-600 rounded-lg shadow-md shadow-brand-500/20 text-white">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
              UniProject <span className="text-brand-400">AI</span>
            </h1>
            <p className="text-[11px] text-slate-400 font-mono tracking-wide">ACADEMIC LIFECYCLE</p>
          </div>
        </div>

        {/* Role badge */}
        <div className="px-5 py-3 border-b border-slate-800/60 bg-slate-900/40">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Logged Role:</span>
            <span className="font-mono px-2 py-0.5 rounded text-[11px] font-semibold bg-brand-950 text-brand-300 border border-brand-800/40">
              {role}
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition ${
                  isActive
                    ? 'bg-brand-600 text-white font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80">
          <div className="flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold text-white truncate">{user?.full_name || 'Academic User'}</p>
              <p className="text-[10px] text-slate-400 truncate font-mono">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 border-b border-slate-800 bg-slate-950/50 backdrop-blur px-4 sm:px-6 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-brand-400 hidden sm:block" />
              <span className="text-xs text-slate-400 font-mono hidden sm:inline">Portal:</span>
              <span className="text-xs font-medium text-slate-200 capitalize">
                {location.pathname.split('/')[1] || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationDropdown />
            <div className="h-6 w-px bg-slate-800" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-brand-700 text-white flex items-center justify-center font-bold text-xs shadow-inner">
                {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
              </div>
              <span className="text-xs font-medium text-slate-200 hidden lg:inline">
                {user?.full_name}
              </span>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-800 bg-slate-950 p-4 space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-900/60">
          <Outlet />
        </main>

        {/* Global Floating MGMU AI Copilot */}
        <GlobalAIBot />
      </div>
    </div>
  );
};
