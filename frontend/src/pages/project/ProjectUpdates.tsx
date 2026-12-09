import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { updateService } from '../../services/updateService';
import { Project, WeeklyUpdate } from '../../types';
import { useAuthStore } from '../../stores/authStore';

export const ProjectUpdates: React.FC = () => {
  const { project } = useOutletContext<{ project: Project }>();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<WeeklyUpdate | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'APPROVED' | 'CHANGES_REQUESTED'>('APPROVED');
  const [reviewComment, setReviewComment] = useState('');

  // New report form state
  const [weekNumber, setWeekNumber] = useState(2);
  const [completedWork, setCompletedWork] = useState('');
  const [currentWork, setCurrentWork] = useState('');
  const [problems, setProblems] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextWeekPlan, setNextWeekPlan] = useState('');
  const [evidence, setEvidence] = useState('');

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['project-updates', project.id],
    queryFn: () => updateService.listReports(project.id),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      updateService.submitReport(project.id, {
        week_number: weekNumber,
        completed_work: completedWork,
        current_work: currentWork,
        problems,
        blockers,
        next_week_plan: nextWeekPlan,
        evidence,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-updates', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-health', project.id] });
      setIsSubmitOpen(false);
      setCompletedWork('');
      setCurrentWork('');
      setNextWeekPlan('');
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () => {
      if (!selectedReport) return Promise.resolve(null);
      return updateService.reviewReport(selectedReport.id, reviewDecision, reviewComment);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-updates', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-health', project.id] });
      setSelectedReport(null);
      setReviewComment('');
    },
  });

  const isTeacher = user?.id === project.teacher_id || user?.role?.name === 'ADMIN';
  const isLeader =
    project.members.some((m) => m.user_id === user?.id && m.role === 'LEADER') ||
    user?.role?.name === 'ADMIN';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
            Weekly Progress Reports ({reports.length})
          </h2>
          <p className="text-xs text-slate-400">
            Official project ledger reviewed and acknowledged by the supervising faculty.
          </p>
        </div>
        {isLeader && (
          <button
            onClick={() => {
              setWeekNumber(reports.length + 1);
              setIsSubmitOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition"
          >
            <Plus className="w-3.5 h-3.5" /> Submit Weekly Report
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading weekly reports...</div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950 p-8 text-center text-xs text-slate-400">
          No weekly reports submitted yet. Project leaders submit weekly progress reports here.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-800 bg-slate-950 p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded font-bold bg-brand-500/10 text-brand-400 border border-brand-500/20">
                    Week {r.week_number}
                  </span>
                  <span className="text-xs text-slate-300">
                    Submitted by <strong>{r.submitted_by?.full_name}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                      r.status === 'APPROVED'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : r.status === 'CHANGES_REQUESTED'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-brand-500/10 text-brand-400 border border-brand-500/20'
                    }`}
                  >
                    {r.status}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <h4 className="font-semibold text-slate-300 mb-1">Completed Deliverables</h4>
                  <p className="text-slate-400 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                    {r.completed_work}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-300 mb-1">Ongoing Focus</h4>
                  <p className="text-slate-400 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                    {r.current_work}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <h4 className="font-semibold text-slate-300 mb-1">Roadblocks & Blockers</h4>
                  <p className="text-slate-400 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                    {r.blockers || 'None reported'}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-300 mb-1">Next Week Objective</h4>
                  <p className="text-slate-400 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                    {r.next_week_plan}
                  </p>
                </div>
              </div>

              {/* Comments & Faculty Review Feedback */}
              {r.comments && r.comments.length > 0 && (
                <div className="pt-2 border-t border-slate-800/60 space-y-2">
                  <h4 className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                    Supervisor Feedback & Comments
                  </h4>
                  {r.comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs flex items-start gap-2"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-brand-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-white">{c.user?.full_name}:</span>{' '}
                        <span className="text-slate-300">{c.comment}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Teacher Review Button */}
              {isTeacher && (
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => {
                      setSelectedReport(r);
                      setReviewDecision('APPROVED');
                      setReviewComment('Work approved for this week.');
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    Faculty Review
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Submit Report Modal */}
      {isSubmitOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Submit Week {weekNumber} Report</h3>
              <button onClick={() => setIsSubmitOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Week Number</label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={weekNumber}
                  onChange={(e) => setWeekNumber(parseInt(e.target.value))}
                  className="mt-1 block w-24 px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Completed Work</label>
                <textarea
                  rows={2}
                  required
                  value={completedWork}
                  onChange={(e) => setCompletedWork(e.target.value)}
                  placeholder="What deliverables did the team finalize this week?"
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Current Work</label>
                <textarea
                  rows={2}
                  required
                  value={currentWork}
                  onChange={(e) => setCurrentWork(e.target.value)}
                  placeholder="What is currently under active development?"
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Blockers / Problems (Optional)</label>
                <textarea
                  rows={2}
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="Any roadblocks requiring supervisor intervention?"
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Next Week Plan</label>
                <textarea
                  rows={2}
                  required
                  value={nextWeekPlan}
                  onChange={(e) => setNextWeekPlan(e.target.value)}
                  placeholder="Planned targets for upcoming week..."
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsSubmitOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!completedWork.trim() || !nextWeekPlan.trim() || submitMutation.isPending}
                onClick={() => submitMutation.mutate()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {submitMutation.isPending ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Review Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Review Week {selectedReport.week_number} Report</h3>
              <button onClick={() => setSelectedReport(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">Review Decision</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setReviewDecision('APPROVED')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition border ${
                    reviewDecision === 'APPROVED'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve Report
                </button>
                <button
                  type="button"
                  onClick={() => setReviewDecision('CHANGES_REQUESTED')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition border ${
                    reviewDecision === 'CHANGES_REQUESTED'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Request Changes
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Feedback Comment</label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Write feedback for the project team..."
                className="w-full text-xs bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!reviewComment.trim() || reviewMutation.isPending}
                onClick={() => reviewMutation.mutate()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {reviewMutation.isPending ? 'Saving...' : 'Submit Feedback'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
