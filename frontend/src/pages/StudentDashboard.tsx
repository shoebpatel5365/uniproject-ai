import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  FolderGit2,
  FileText,
  MailCheck,
  ArrowRight,
  PlusCircle,
  Sparkles,
  ChevronRight,
  GraduationCap,
  MessageSquare,
  Megaphone,
  Bell,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import { projectService } from '../services/projectService';
import { proposalService } from '../services/proposalService';
import { notificationService } from '../services/notificationService';
import { HealthGauge } from '../components/HealthGauge';
import { useAuthStore } from '../stores/authStore';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuthStore();

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['projects'],
    queryFn: projectService.listProjects,
  });

  const { data: proposals = [], isLoading: loadingProposals } = useQuery({
    queryKey: ['proposals'],
    queryFn: proposalService.listProposals,
  });

  const { data: invitations = [] } = useQuery({
    queryKey: ['invitations'],
    queryFn: projectService.listMyInvitations,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.listNotifications,
  });

  // Filter notifications sent by supervisors
  const supervisorNotices = notifications.filter((n) =>
    ['SUPERVISOR_REMINDER', 'SUPERVISOR_ASSIGNED', 'SUPERVISOR_BROADCAST'].includes(n.type)
  );

  const activeProposals = proposals.filter((p) =>
    ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED'].includes(p.status)
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
                STUDENT ERP PORTAL
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Roll / ID: {user?.student_profile?.student_id_number || 'STU-2026'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Welcome back, {user?.full_name}
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Track your capstone proposals, active team workspaces, weekly report deadlines, and supervisor feedback.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/student/proposals/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-brand-600/20 transition"
            >
              <PlusCircle className="w-4 h-4" />
              New Proposal ({3 - activeProposals.length} remaining)
            </Link>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────── */}
      {/* ASSIGNED FACULTY SUPERVISOR & ANNOUNCEMENTS BANNER         */}
      {/* ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Assigned Supervisor Info (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-brand-400" />
              Assigned Faculty Supervisor(s)
            </h2>
            <span className="text-[11px] text-slate-400">
              {projects.length} Assigned Guide{projects.length === 1 ? '' : 's'}
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
              You are not currently enrolled in any active capstone projects. Submit a proposal to be assigned a faculty supervisor.
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl border border-brand-500/30 bg-slate-900/80 p-5 shadow-sm hover:border-brand-500/50 transition relative overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="p-3 bg-brand-500/10 text-brand-400 rounded-xl border border-brand-500/20 flex-shrink-0">
                        <GraduationCap className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 font-semibold border border-brand-500/30">
                            ASSIGNED GUIDE
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            Group: <strong className="text-slate-200">{proj.group?.name || 'Assigned Group'}</strong>
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white mt-1">
                          Prof. {proj.teacher?.full_name || 'Assigned Faculty Guide'}
                        </h3>
                        <p className="text-xs text-slate-400">
                          {proj.teacher?.teacher_profile?.designation || 'Faculty Supervisor'} • {proj.teacher?.email}
                        </p>
                        <p className="text-[11px] text-brand-400/90 mt-1 font-medium">
                          Capstone Project: {proj.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                      <Link
                        to={`/projects/${proj.id}/chat`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-brand-400" />
                        Team Chat
                      </Link>
                      <Link
                        to={`/projects/${proj.id}/overview`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition"
                      >
                        Workspace <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Supervisor Notices & Reminders Feed (1 col) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-400" />
              Supervisor Notices & Reminders
            </h2>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3 min-h-[160px]">
            {supervisorNotices.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 space-y-1">
                <Bell className="w-6 h-6 mx-auto text-slate-600 mb-1" />
                <p>No new supervisor reminders</p>
                <p className="text-[11px] text-slate-600">
                  When your supervisor posts notices or deadlines, they will appear right here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {supervisorNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="p-3 rounded-lg bg-slate-900 border border-slate-800/80 hover:border-slate-700 transition space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/20">
                        REMINDER
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(notice.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white">{notice.title}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{notice.message}</p>
                    {notice.link && (
                      <Link
                        to={notice.link}
                        className="inline-flex items-center gap-1 text-[10px] text-brand-400 hover:text-brand-300 mt-1 font-medium"
                      >
                        View Project Workspace →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Projects</span>
            <FolderGit2 className="w-4 h-4 text-brand-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{projects.length}</p>
          <span className="text-[11px] text-slate-500">Enrolled project groups</span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Proposals</span>
            <FileText className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{activeProposals.length}/3</p>
          <span className="text-[11px] text-slate-500">Allowed active slots</span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Team Invitations</span>
            <MailCheck className="w-4 h-4 text-purple-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{invitations.length}</p>
          <span className="text-[11px] text-slate-500">Pending review</span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">AI Monitoring</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">
            {projects.length > 0 ? `${projects[0].health_score.toFixed(1)}%` : '100%'}
          </p>
          <span className="text-[11px] text-emerald-400">Deterministic tracking</span>
        </div>
      </div>

      {/* Active Projects Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
            Enrolled Projects
          </h2>
          {projects.length > 0 && (
            <span className="text-xs text-slate-400">Click a project to enter its workspace</span>
          )}
        </div>

        {loadingProjects ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-8 text-center">
            <FolderGit2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-300">No active projects yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Submit a project proposal. When your assigned faculty supervisor approves it, your project and team group will be instantiated automatically!
            </p>
            <Link
              to="/student/proposals/new"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-300"
            >
              Submit Proposal Now <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => (
              <Link
                key={proj.id}
                to={`/projects/${proj.id}/overview`}
                className="group rounded-xl border border-slate-800 bg-slate-950 p-5 hover:border-brand-500/50 hover:bg-slate-900/60 transition shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-950 text-brand-300 border border-brand-800/40">
                      {proj.status}
                    </span>
                    <HealthGauge score={proj.health_score} size="sm" />
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-brand-300 transition leading-snug">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {proj.description}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                  <span>Supervisor: Prof. {proj.teacher?.full_name}</span>
                  <span className="flex items-center gap-1 text-brand-400 font-medium group-hover:translate-x-1 transition">
                    Workspace <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Proposals Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
            Submitted Capstone Proposals
          </h2>
          <Link
            to="/student/proposals"
            className="text-xs text-brand-400 hover:text-brand-300 font-medium"
          >
            View all proposals →
          </Link>
        </div>

        {loadingProposals ? (
          <div className="py-6 text-center text-xs text-slate-400">Loading proposals...</div>
        ) : proposals.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
            You have not created any proposals yet.
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
            <table className="min-w-full divide-y divide-slate-800 text-xs">
              <thead className="bg-slate-900/60 font-mono text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-left">Proposal Title</th>
                  <th className="px-4 py-3 text-left">Supervisor</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {proposals.slice(0, 5).map((prop) => (
                  <tr key={prop.id} className="hover:bg-slate-900/40 transition">
                    <td className="px-4 py-3 font-medium text-white max-w-xs truncate">
                      {prop.title}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {prop.preferred_teacher?.full_name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                          prop.status === 'APPROVED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : prop.status === 'REVISION_REQUESTED'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : prop.status === 'REJECTED'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : prop.status === 'SUBMITTED'
                            ? 'bg-brand-500/10 text-brand-400 border border-brand-500/20'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {prop.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(prop.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/student/proposals`}
                        className="text-brand-400 hover:text-brand-300 font-medium"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
