import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  FolderGit2,
  FileCheck2,
  Clock,
  ArrowRight,
  CheckCircle,
  XCircle,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Send,
  BellRing,
  Users,
  MessageSquare,
  Check,
  Megaphone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { projectService } from '../services/projectService';
import { proposalService } from '../services/proposalService';
import { HealthGauge } from '../components/HealthGauge';
import { useAuthStore } from '../stores/authStore';
import { Proposal } from '../types';

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'APPROVED' | 'REJECTED' | 'REVISION_REQUESTED'>('APPROVED');
  const [reviewComment, setReviewComment] = useState('');

  // Supervisor Group Reminder Form State
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [broadcastTitle, setBroadcastTitle] = useState<string>('Faculty Supervisor Assignment Notice');
  const [broadcastMessage, setBroadcastMessage] = useState<string>('');
  const [broadcastType, setBroadcastType] = useState<string>('SUPERVISOR_REMINDER');

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['projects'],
    queryFn: projectService.listProjects,
  });

  const { data: proposals = [], isLoading: loadingProposals } = useQuery({
    queryKey: ['proposals'],
    queryFn: proposalService.listProposals,
  });

  const pendingProposals = proposals.filter((p) => ['SUBMITTED', 'UNDER_REVIEW'].includes(p.status));

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProposal) return;
      return await proposalService.reviewProposal(selectedProposal.id, reviewDecision, reviewComment);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setSelectedProposal(null);
      setReviewComment('');
      toast.success('Proposal decision committed.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to review proposal');
    },
  });

  // Direct Claim Supervision Mutation (Faculty decides which group to monitor)
  const claimMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      return await proposalService.claimSupervision(proposalId);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success(`You have selected to monitor "${data.title}"! Added to your monitored groups.`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to claim group supervision');
    },
  });

  // Broadcast Reminder Mutation
  const broadcastMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProjectId) {
        throw new Error('Please select an assigned student group.');
      }
      if (!broadcastMessage.trim()) {
        throw new Error('Please enter the reminder message.');
      }
      return await projectService.broadcastReminder(selectedProjectId, {
        title: broadcastTitle.trim() || 'Supervisor Notice',
        message: broadcastMessage.trim(),
        broadcast_type: broadcastType,
      });
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Reminder sent to assigned group!');
      setBroadcastMessage('');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to broadcast reminder.');
    },
  });

  const avgHealth =
    projects.length > 0
      ? projects.reduce((acc, p) => acc + p.health_score, 0) / projects.length
      : 100.0;

  // Handler for quick reminder presets
  const handleApplyTemplate = (type: 'intro' | 'weekly' | 'milestone') => {
    const targetProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
    const projectTitle = targetProject ? `"${targetProject.title}"` : 'your capstone project';

    if (type === 'intro') {
      setBroadcastTitle('Faculty Supervisor Assignment Notice');
      setBroadcastType('SUPERVISOR_ASSIGNED');
      setBroadcastMessage(
        `Greetings team! I am Prof. ${user?.full_name || 'your faculty supervisor'}, your officially assigned supervisor for ${projectTitle}. Please review your proposed architecture, milestones, and prepare your initial project sync.`
      );
    } else if (type === 'weekly') {
      setBroadcastTitle('Weekly Progress Report Deadline');
      setBroadcastType('SUPERVISOR_REMINDER');
      setBroadcastMessage(
        `Dear Team, this is a reminder to submit your weekly progress report and updated task logs for ${projectTitle}. Please ensure all member contributions are recorded before the weekly deadline.`
      );
    } else if (type === 'milestone') {
      setBroadcastTitle('Milestone Review & Code Submission');
      setBroadcastType('SUPERVISOR_REMINDER');
      setBroadcastMessage(
        `Milestone Review Notice: Please ensure all project documentation, commit histories, and benchmark results for ${projectTitle} are uploaded to your workspace for evaluation.`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                FACULTY SUPERVISOR PORTAL
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {user?.teacher_profile?.faculty_id_number || 'FAC-2026'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Professor {user?.full_name}
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Supervise student capstones, send reminders to assigned teams, review weekly reports, and monitor progress metrics.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Supervised Groups</span>
            <FolderGit2 className="w-4 h-4 text-brand-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{projects.length}</p>
          <span className="text-[11px] text-slate-500">Assigned teams</span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Pending Proposals</span>
            <FileCheck2 className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{pendingProposals.length}</p>
          <span className="text-[11px] text-amber-400">Requires decision</span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Average Team Health</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{avgHealth.toFixed(1)}%</p>
          <span className="text-[11px] text-slate-500">Across supervised teams</span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Supervision Load</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white font-mono">{projects.length}/10</p>
          <span className="text-[11px] text-slate-500">Maximum capacity</span>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────── */}
      {/* TEACHER REMINDER & BROADCAST PANEL TO ASSIGNED GROUPS      */}
      {/* ────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-brand-500/30 bg-slate-950 p-6 shadow-xl space-y-4 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-500/10 text-brand-400 rounded-lg border border-brand-500/20">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Send Notice or Reminder to Assigned Student Groups
              </h2>
              <p className="text-xs text-slate-400">
                Notify your assigned capstone groups so students know you are their supervisor and receive timely reminders.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300">
            {projects.length} Active Group{projects.length === 1 ? '' : 's'}
          </span>
        </div>

        {projects.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            You do not have any assigned project groups yet. When you approve a student proposal, the project group will appear here.
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              broadcastMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Select Assigned Group */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Select Assigned Student Group / Project
                </label>
                <select
                  required
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full text-xs bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  <option value="">-- Choose Assigned Group --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.group?.name || 'Group'} — {p.title} ({p.members?.length || 0} students)
                    </option>
                  ))}
                </select>
              </div>

              {/* Notice Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subject / Notice Title
                </label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="e.g. Supervisor Introduction or Weekly Report Reminder"
                  className="w-full text-xs bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Quick Templates */}
            <div>
              <div className="text-[11px] text-slate-400 font-semibold mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Quick Message Templates:
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyTemplate('intro')}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs text-brand-300 transition"
                >
                  👨‍🏫 Supervisor Introduction Notice
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyTemplate('weekly')}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs text-amber-300 transition"
                >
                  ⏰ Weekly Report Deadline Reminder
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyTemplate('milestone')}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs text-emerald-300 transition"
                >
                  🎯 Milestone Code & Review Reminder
                </button>
              </div>
            </div>

            {/* Message Textarea */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Notice & Reminder Details
              </label>
              <textarea
                rows={3}
                required
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                placeholder="Type your official announcement or reminder for the selected group members..."
                className="w-full text-xs bg-slate-900 border border-slate-700/80 rounded-lg p-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500">
                Notice will be sent as an in-app notification to all students and posted to their team chat.
              </span>
              <button
                type="submit"
                disabled={broadcastMutation.isPending || !selectedProjectId || !broadcastMessage.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {broadcastMutation.isPending ? 'Broadcasting...' : 'Broadcast to Group'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Available Student Groups Pool (Faculty Decides Which Group to Monitor) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" />
              Available Student Groups Pool ({pendingProposals.length} Available)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Faculty members review and decide which student groups to monitor. Click <strong className="text-purple-300">"Select to Monitor"</strong> to take official supervision.
            </p>
          </div>
        </div>

        {pendingProposals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
            No unassigned student proposals in the pool. All student groups have been claimed or reviewed.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingProposals.map((prop) => (
              <div
                key={prop.id}
                className="rounded-xl border border-purple-500/20 bg-slate-950 p-5 shadow-sm flex flex-col justify-between hover:border-purple-500/40 transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-brand-400">
                      Team Leader: {prop.student?.full_name} ({prop.student?.email})
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                      {prop.status === 'SUBMITTED' ? 'Awaiting Faculty' : prop.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{prop.title}</h3>
                  <p className="text-xs text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                    {prop.abstract}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {prop.technologies.slice(0, 4).map((tech, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Submitted {new Date(prop.created_at).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => claimMutation.mutate(prop.id)}
                      disabled={claimMutation.isPending}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shadow transition disabled:opacity-50"
                      title="Officially take supervision and start monitoring this student group"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {claimMutation.isPending ? 'Assigning...' : 'Select to Monitor'}
                    </button>
                    <button
                      onClick={() => {
                        setSelectedProposal(prop);
                        setReviewDecision('APPROVED');
                        setReviewComment(`Approved by Prof. ${user?.full_name || 'Faculty'}. Assigned to supervise this team.`);
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-medium border border-slate-700 transition"
                    >
                      Details & Feedback
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedProposal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Review Proposal Decision</h3>
                <p className="text-xs text-slate-400">{selectedProposal.title}</p>
              </div>
              <button
                onClick={() => setSelectedProposal(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-300 font-semibold mb-1">Proposed Solution:</p>
              <p className="text-xs text-slate-400 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800">
                {selectedProposal.proposed_solution}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">Decision Action</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setReviewDecision('APPROVED')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition border ${
                    reviewDecision === 'APPROVED'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Approve & Provision
                </button>
                <button
                  type="button"
                  onClick={() => setReviewDecision('REVISION_REQUESTED')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition border ${
                    reviewDecision === 'REVISION_REQUESTED'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Request Changes
                </button>
                <button
                  type="button"
                  onClick={() => setReviewDecision('REJECTED')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition border ${
                    reviewDecision === 'REJECTED'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Faculty Feedback & Instructions
              </label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Provide constructive academic evaluation or required changes..."
                className="w-full text-xs bg-slate-950 border border-slate-700/80 rounded-lg p-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedProposal(null)}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reviewMutation.isPending || !reviewComment.trim()}
                onClick={() => reviewMutation.mutate()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {reviewMutation.isPending ? 'Executing Transaction...' : 'Commit Decision'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supervised Projects Catalog */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
          Supervised Capstone Projects ({projects.length})
        </h2>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
            No approved projects under your supervision yet.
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
                  <h3 className="text-base font-bold text-white group-hover:text-brand-300 transition">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {proj.description}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                  <span>Group: {proj.group?.name || 'Assigned Group'} ({proj.members?.length || 0} students)</span>
                  <span className="flex items-center gap-1 text-brand-400 font-medium group-hover:translate-x-1 transition">
                    Supervise Workspace <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
