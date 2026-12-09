import React from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle,
  AlertTriangle,
  Clock,
  Calendar,
  Users,
  FolderGit2,
  TrendingUp,
  History,
} from 'lucide-react';
import { projectService } from '../../services/projectService';
import { Project, ProjectHealth, ProjectEvent } from '../../types';
import { HealthGauge } from '../../components/HealthGauge';

export const ProjectOverview: React.FC = () => {
  const { project } = useOutletContext<{ project: Project }>();

  const { data: health } = useQuery({
    queryKey: ['project-health', project.id],
    queryFn: () => projectService.getHealth(project.id),
  });

  const { data: events = [] } = useQuery({
    queryKey: ['project-events', project.id],
    queryFn: () => projectService.getEvents(project.id),
  });

  return (
    <div className="space-y-6">
      {/* Deterministic Health Breakdown */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
              DETERMINISTIC EVALUATION
            </span>
            <h3 className="text-base font-bold text-white">Project Health Score Breakdown</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Mathematically computed from task completion, milestone timeliness, weekly reports, and attendance.
            </p>
          </div>
          <HealthGauge score={health?.overall_score ?? project.health_score} size="lg" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Tasks Score</span>
              <span className="font-mono text-white font-semibold">{health?.task_score ?? 100}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-brand-500 h-full rounded-full"
                style={{ width: `${health?.task_score ?? 100}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">
              {health?.completed_tasks ?? 0}/{health?.total_tasks ?? 0} tasks completed
            </span>
          </div>

          <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Milestones Score</span>
              <span className="font-mono text-white font-semibold">{health?.milestone_score ?? 100}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-purple-500 h-full rounded-full"
                style={{ width: `${health?.milestone_score ?? 100}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">
              {health?.completed_milestones ?? 0}/{health?.total_milestones ?? 0} completed
            </span>
          </div>

          <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Weekly Reports</span>
              <span className="font-mono text-white font-semibold">{health?.report_score ?? 100}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full"
                style={{ width: `${health?.report_score ?? 100}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">
              {health?.submitted_reports_count ?? 0} weekly reports reviewed
            </span>
          </div>

          <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Meeting Activity</span>
              <span className="font-mono text-white font-semibold">{health?.activity_score ?? 90}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-amber-500 h-full rounded-full"
                style={{ width: `${health?.activity_score ?? 90}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">Regular sprint cadence</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Project Description & Roster */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-2">
              Scope of Work & Specification
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
              {project.description}
            </p>
          </div>

          {/* Team roster quick card */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                Project Roster ({project.members.length})
              </h3>
              <Link to={`/projects/${project.id}/team`} className="text-xs text-brand-400 hover:underline">
                Manage Team →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {project.members.map((m) => (
                <div key={m.id} className="p-3 bg-slate-900 rounded-lg border border-slate-800 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-brand-400">
                    {m.user?.full_name ? m.user.full_name[0] : 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{m.user?.full_name}</p>
                    <span className="text-[10px] font-mono text-slate-400">{m.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Event Timeline */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
            <History className="w-4 h-4 text-brand-400" /> Project Event Timeline
          </h3>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-4 max-h-[500px] overflow-y-auto">
            {events.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-6">No events recorded yet</div>
            ) : (
              events.map((evt) => (
                <div key={evt.id} className="border-l-2 border-brand-500/40 pl-3 space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-brand-400 font-semibold">{evt.event_type}</span>
                    <span className="text-slate-500">{new Date(evt.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-300">{evt.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
