import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Milestone as MilestoneIcon, Plus, Calendar, CheckCircle2, Clock, X } from 'lucide-react';
import { milestoneService } from '../../services/milestoneService';
import { Project, Milestone } from '../../types';
import { useAuthStore } from '../../stores/authStore';

export const ProjectMilestones: React.FC = () => {
  const { project } = useOutletContext<{ project: Project }>();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [plannedDate, setPlannedDate] = useState('');

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ['project-milestones', project.id],
    queryFn: () => milestoneService.listMilestones(project.id),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      milestoneService.createMilestone(project.id, {
        title,
        description,
        planned_date: plannedDate,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-milestones', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-health', project.id] });
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setPlannedDate('');
    },
  });

  const isLeaderOrTeacher =
    user?.id === project.teacher_id ||
    project.members.some((m) => m.user_id === user?.id && m.role === 'LEADER') ||
    user?.role?.name === 'ADMIN';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
            Project Milestones Timeline ({milestones.length})
          </h2>
          <p className="text-xs text-slate-400">
            Progress is automatically computed by the backend based on underlying completed tasks.
          </p>
        </div>
        {isLeaderOrTeacher && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add Milestone
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading milestones...</div>
      ) : milestones.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950 p-8 text-center text-xs text-slate-400">
          No milestones defined yet. Click "Add Milestone" to establish your project timeline.
        </div>
      ) : (
        <div className="space-y-4">
          {milestones.map((m, idx) => (
            <div
              key={m.id}
              className="rounded-xl border border-slate-800 bg-slate-950 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20 font-bold">
                    Phase {idx + 1}
                  </span>
                  <h3 className="text-sm font-bold text-white">{m.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                      m.status === 'COMPLETED'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : m.status === 'IN_PROGRESS'
                        ? 'bg-brand-500/10 text-brand-400 border border-brand-500/20'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {m.status}
                  </span>
                  <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" /> Target: {m.planned_date}
                  </span>
                </div>
              </div>

              {m.description && (
                <p className="text-xs text-slate-300 leading-relaxed">{m.description}</p>
              )}

              {/* Progress bar */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400">Deliverable Completion</span>
                  <span className="font-mono font-semibold text-white">{m.progress.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      m.progress >= 100
                        ? 'bg-emerald-500'
                        : m.progress > 50
                        ? 'bg-brand-500'
                        : 'bg-purple-500'
                    }`}
                    style={{ width: `${Math.min(100, m.progress)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Milestone Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Create Project Milestone</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Milestone Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Phase 2: Core Algorithm Prototype"
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Target Delivery Date</label>
                <input
                  type="date"
                  required
                  value={plannedDate}
                  onChange={(e) => setPlannedDate(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key milestones and deliverables..."
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!title.trim() || !plannedDate || createMutation.isPending}
                onClick={() => createMutation.mutate()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {createMutation.isPending ? 'Creating...' : 'Save Milestone'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
