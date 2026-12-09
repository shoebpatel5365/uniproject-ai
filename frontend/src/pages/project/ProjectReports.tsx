import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Printer,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  AlertTriangle,
  GraduationCap,
  Calendar,
  Users,
  Award,
} from 'lucide-react';
import { projectService } from '../../services/projectService';
import { milestoneService } from '../../services/milestoneService';
import { taskService } from '../../services/taskService';
import { updateService } from '../../services/updateService';
import { HealthGauge } from '../../components/HealthGauge';

export const ProjectReports: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectService.getProject(projectId!),
    enabled: !!projectId,
  });

  const { data: health } = useQuery({
    queryKey: ['project-health', projectId],
    queryFn: () => projectService.getHealth(projectId!),
    enabled: !!projectId,
  });

  const { data: milestones = [] } = useQuery({
    queryKey: ['project-milestones', projectId],
    queryFn: () => milestoneService.listMilestones(projectId!),
    enabled: !!projectId,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['project-tasks', projectId],
    queryFn: () => taskService.listTasks(projectId!),
    enabled: !!projectId,
  });

  const { data: updates = [] } = useQuery({
    queryKey: ['project-updates', projectId],
    queryFn: () => updateService.listReports(projectId!),
    enabled: !!projectId,
  });

  const handlePrint = () => {
    window.print();
  };

  if (loadingProject || !project) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
      </div>
    );
  }

  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const overdueTasks = tasks.filter(
    (t) => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'COMPLETED'
  ).length;

  return (
    <div className="space-y-6">
      {/* Top action bar - Hidden when printing */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-brand-400" />
            Executive Capstone Status Report
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Official academic synthesis formatted for project defense, accreditation, and department archives.
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 shadow-md transition"
        >
          <Printer className="w-4 h-4 text-brand-400" />
          <span>Print / Export PDF</span>
        </button>
      </div>

      {/* Printable Report Document Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-8 shadow-2xl space-y-8 print:border-none print:bg-white print:text-black print:p-0">
        {/* Academic Header */}
        <div className="border-b border-slate-800 print:border-black/20 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-brand-400 print:text-black mb-1">
              <GraduationCap className="w-4 h-4" />
              <span>UNIPROJECT AI — OFFICIAL ACADEMIC AUDIT</span>
            </div>
            <h1 className="text-2xl font-black text-white print:text-black tracking-tight">
              {project.title}
            </h1>
            <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
              Academic Department: <span className="font-semibold text-slate-200 print:text-black">{project.department?.name || 'Department of Computer Science & Engineering'}</span>
            </p>
          </div>

          <div className="text-left sm:text-right text-xs text-slate-400 print:text-gray-600 font-mono">
            <p>Generated: {new Date().toLocaleDateString()}</p>
            <p>Status: <span className="text-emerald-400 print:text-black font-bold">{project.status}</span></p>
            <p>ID: {project.id.slice(0, 8)}</p>
          </div>
        </div>

        {/* Project Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl border border-slate-900 bg-slate-900/40 print:bg-gray-100 print:border-gray-300">
          <div>
            <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 uppercase">Supervisor</span>
            <p className="text-xs font-bold text-white print:text-black mt-0.5">
              {project.teacher?.full_name || 'Assigned Faculty'}
            </p>
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 uppercase">Team Size</span>
            <p className="text-xs font-bold text-white print:text-black mt-0.5">
              {project.members?.length || 1} Registered Members
            </p>
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 uppercase">Milestones Progress</span>
            <p className="text-xs font-bold text-brand-400 print:text-black mt-0.5">
              {milestones.filter((m) => m.status === 'COMPLETED').length} / {milestones.length} Completed
            </p>
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 uppercase">Weekly Reports</span>
            <p className="text-xs font-bold text-white print:text-black mt-0.5">
              {updates.length} Submissions Logged
            </p>
          </div>
        </div>

        {/* Health Score & Multi-Factor Telemetry */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/20 p-5 print:border-gray-300">
          <h4 className="text-xs font-bold text-white print:text-black uppercase tracking-wider font-mono mb-4 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-brand-400 print:text-black" />
            Deterministic Project Health Analysis
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
            <div className="flex flex-col items-center justify-center p-3 text-center border-b md:border-b-0 md:border-r border-slate-800 print:border-gray-300">
              <HealthGauge score={health?.overall_score ?? project.health_score} size="lg" />
              <span className="text-[11px] font-mono text-slate-400 print:text-gray-600 mt-2">
                Overall Index
              </span>
            </div>

            <div className="md:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 print:bg-white print:border-gray-300 text-center">
                <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 block">Task Health</span>
                <span className="text-lg font-bold text-white print:text-black font-mono">
                  {health?.task_score ?? 80}%
                </span>
                <span className="text-[10px] text-slate-400 print:text-gray-600 block mt-0.5">
                  {completedTasks}/{tasks.length} Done
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 print:bg-white print:border-gray-300 text-center">
                <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 block">Milestones</span>
                <span className="text-lg font-bold text-white print:text-black font-mono">
                  {health?.milestone_score ?? 85}%
                </span>
                <span className="text-[10px] text-slate-400 print:text-gray-600 block mt-0.5">
                  Scheduled vs Actual
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 print:bg-white print:border-gray-300 text-center">
                <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 block">Reports Rate</span>
                <span className="text-lg font-bold text-white print:text-black font-mono">
                  {health?.report_score ?? 90}%
                </span>
                <span className="text-[10px] text-slate-400 print:text-gray-600 block mt-0.5">
                  {updates.length} Submitted
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 print:bg-white print:border-gray-300 text-center">
                <span className="text-[10px] font-mono text-slate-400 print:text-gray-500 block">Active Risks</span>
                <span className="text-lg font-bold text-rose-400 print:text-black font-mono">
                  {overdueTasks} Overdue
                </span>
                <span className="text-[10px] text-slate-400 print:text-gray-600 block mt-0.5">
                  Urgent Attention
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Milestone Schedule */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white print:text-black uppercase tracking-wider font-mono">
            Milestone Completion Matrix
          </h4>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300 print:text-black">
              <thead className="border-b border-slate-800 print:border-gray-300 text-slate-400 print:text-gray-700 font-mono text-[11px]">
                <tr>
                  <th className="py-2.5 font-medium">Milestone Title</th>
                  <th className="py-2.5 font-medium">Planned Target</th>
                  <th className="py-2.5 font-medium">Completion Date</th>
                  <th className="py-2.5 font-medium">Progress</th>
                  <th className="py-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-gray-300">
                {milestones.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500 italic">
                      No milestones recorded.
                    </td>
                  </tr>
                ) : (
                  milestones.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 font-semibold text-white print:text-black">{m.title}</td>
                      <td className="py-3 font-mono text-slate-400 print:text-gray-600">{m.planned_date}</td>
                      <td className="py-3 font-mono text-slate-400 print:text-gray-600">
                        {m.actual_completion_date || '—'}
                      </td>
                      <td className="py-3 font-mono text-slate-300 print:text-black">{m.progress}%</td>
                      <td className="py-3 text-right">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-800 text-slate-300 print:border print:border-gray-400">
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Weekly Submissions Log */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white print:text-black uppercase tracking-wider font-mono">
            Supervisor Weekly Review Audits
          </h4>

          <div className="space-y-2">
            {updates.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No weekly updates submitted yet.</p>
            ) : (
              updates.slice(0, 5).map((up) => (
                <div
                  key={up.id}
                  className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/30 print:bg-white print:border-gray-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white print:text-black">Week {up.week_number} Report</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 print:border print:border-gray-400">
                        {up.status}
                      </span>
                    </div>
                    <p className="text-slate-400 print:text-gray-600 line-clamp-1">
                      <span className="font-medium text-slate-300 print:text-gray-800">Completed:</span>{' '}
                      {up.completed_work}
                    </p>
                  </div>

                  <div className="text-[11px] text-slate-400 print:text-gray-600 font-mono sm:text-right">
                    <span>Submitted by {up.submitted_by?.full_name || 'Team'}</span>
                    <span className="block text-[10px] text-slate-500">
                      {new Date(up.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Signatures for Defense / Approval */}
        <div className="pt-10 border-t border-slate-800 print:border-black/30 grid grid-cols-2 gap-8 text-xs">
          <div className="space-y-10">
            <p className="text-slate-400 print:text-gray-600 font-mono text-[10px] uppercase">
              Faculty Supervisor Endorsement
            </p>
            <div className="border-t border-dashed border-slate-700 print:border-black/50 pt-2">
              <p className="font-bold text-white print:text-black">
                {project.teacher?.full_name || 'Supervisor Signature'}
              </p>
              <p className="text-[10px] text-slate-500 print:text-gray-600">Date: ________________________</p>
            </div>
          </div>

          <div className="space-y-10">
            <p className="text-slate-400 print:text-gray-600 font-mono text-[10px] uppercase">
              Department Head Verification
            </p>
            <div className="border-t border-dashed border-slate-700 print:border-black/50 pt-2">
              <p className="font-bold text-white print:text-black">Head of Department / Academic Dean</p>
              <p className="text-[10px] text-slate-500 print:text-gray-600">Date: ________________________</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
