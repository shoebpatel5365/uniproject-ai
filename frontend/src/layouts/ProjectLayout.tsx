import React from 'react';
import { Outlet, useParams, NavLink, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  LayoutDashboard,
  Users,
  CheckSquare,
  Milestone as MilestoneIcon,
  CalendarDays,
  FolderOpen,
  MessageSquare,
  Video,
  Sparkles,
  FileSpreadsheet,
} from 'lucide-react';
import { projectService } from '../services/projectService';
import { HealthGauge } from '../components/HealthGauge';
import { GlobalAIBot } from '../components/GlobalAIBot';

export const ProjectLayout: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectService.getProject(projectId!),
    enabled: !!projectId,
  });

  const tabs = [
    { label: 'Overview', path: `/projects/${projectId}/overview`, icon: LayoutDashboard },
    { label: 'Team', path: `/projects/${projectId}/team`, icon: Users },
    { label: 'Tasks', path: `/projects/${projectId}/tasks`, icon: CheckSquare },
    { label: 'Milestones', path: `/projects/${projectId}/milestones`, icon: MilestoneIcon },
    { label: 'Weekly Reports', path: `/projects/${projectId}/updates`, icon: CalendarDays },
    { label: 'Documents', path: `/projects/${projectId}/documents`, icon: FolderOpen },
    { label: 'Team Chat', path: `/projects/${projectId}/chat`, icon: MessageSquare },
    { label: 'Meetings', path: `/projects/${projectId}/meetings`, icon: Video },
    { label: 'AI Assistant', path: `/projects/${projectId}/ai`, icon: Sparkles },
    { label: 'Summary Report', path: `/projects/${projectId}/reports`, icon: FileSpreadsheet },
  ];

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center max-w-xl mx-auto my-12">
        <h3 className="text-base font-semibold text-rose-400">Access Denied or Project Not Found</h3>
        <p className="text-xs text-slate-300 mt-2">
          You do not have authorization to view this project or it does not exist.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Project Header Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                to="/"
                className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </Link>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-mono text-brand-400">{project.department?.code || 'CSE'}</span>
              <span className="text-slate-600">•</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono font-medium bg-slate-800 text-slate-300 border border-slate-700">
                {project.status}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{project.title}</h2>
            <p className="text-xs text-slate-400 mt-1">
              Supervising Faculty: <span className="text-slate-200 font-medium">{project.teacher?.full_name}</span>
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800/80">
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Deterministic Health</div>
              <HealthGauge score={project.health_score} size="md" />
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-6 flex gap-1 border-t border-slate-800/80 pt-4 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                    isActive
                      ? 'bg-brand-600 text-white font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Subpage Viewport */}
      <div>
        <Outlet context={{ project }} />
      </div>

      {/* Global Floating MGMU AI Copilot */}
      <GlobalAIBot />
    </div>
  );
};
