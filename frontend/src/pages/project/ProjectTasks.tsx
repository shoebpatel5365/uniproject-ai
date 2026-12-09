import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  User,
  Send,
  Calendar,
  X,
} from 'lucide-react';
import { taskService } from '../../services/taskService';
import { milestoneService } from '../../services/milestoneService';
import { Project, Task, TaskPriority, TaskStatus } from '../../types';
import { useAuthStore } from '../../stores/authStore';

export const ProjectTasks: React.FC = () => {
  const { project } = useOutletContext<{ project: Project }>();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newComment, setNewComment] = useState('');

  // Task form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [milestoneId, setMilestoneId] = useState('');
  const [assignedUserId, setAssignedUserId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState(10);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['project-tasks', project.id],
    queryFn: () => taskService.listTasks(project.id),
  });

  const { data: milestones = [] } = useQuery({
    queryKey: ['project-milestones', project.id],
    queryFn: () => milestoneService.listMilestones(project.id),
  });

  const createTaskMutation = useMutation({
    mutationFn: () =>
      taskService.createTask(project.id, {
        title,
        description,
        priority,
        milestone_id: milestoneId || undefined,
        assigned_user_id: assignedUserId || undefined,
        due_date: dueDate || undefined,
        estimated_hours: estimatedHours,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-tasks', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-milestones', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-health', project.id] });
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, newStatus }: { taskId: string; newStatus: TaskStatus }) =>
      taskService.updateTask(taskId, { status: newStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-tasks', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-milestones', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-health', project.id] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: () => {
      if (!selectedTask || !newComment.trim()) return Promise.resolve(null);
      return taskService.commentTask(selectedTask.id, newComment);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-tasks', project.id] });
      setNewComment('');
    },
  });

  const columns: { label: string; status: TaskStatus; color: string }[] = [
    { label: 'To Do', status: 'TODO', color: 'border-slate-700 bg-slate-900/40 text-slate-300' },
    { label: 'In Progress', status: 'IN_PROGRESS', color: 'border-brand-500/30 bg-brand-950/20 text-brand-300' },
    { label: 'Blocked', status: 'BLOCKED', color: 'border-rose-500/30 bg-rose-950/20 text-rose-300' },
    { label: 'Completed', status: 'COMPLETED', color: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300' },
  ];

  const getPriorityBadge = (p: TaskPriority) => {
    switch (p) {
      case 'CRITICAL':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'HIGH':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'MEDIUM':
        return 'bg-brand-500/10 text-brand-400 border-brand-500/20';
      default:
        return 'bg-slate-800 text-slate-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
            Task Kanban Board ({tasks.length} total)
          </h2>
          <p className="text-xs text-slate-400">Drag or switch statuses to automatically update milestone progress.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition"
        >
          <Plus className="w-3.5 h-3.5" /> New Task
        </button>
      </div>

      {/* Kanban Board Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <div
              key={col.status}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 flex flex-col min-h-[480px]"
            >
              <div className={`p-2.5 rounded-lg border mb-3 flex items-center justify-between ${col.color}`}>
                <span className="font-mono text-xs font-bold uppercase">{col.label}</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-slate-900/60 font-semibold">
                  {colTasks.length}
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-brand-500/40 hover:bg-slate-850 cursor-pointer transition shadow-sm space-y-2 group"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getPriorityBadge(task.priority)}`}>
                        {task.priority}
                      </span>
                      {task.milestone && (
                        <span className="text-[10px] text-slate-500 truncate max-w-[100px]">
                          {task.milestone.title}
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-semibold text-white group-hover:text-brand-300 transition leading-snug">
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-500" />
                        <span>{task.assigned_user?.full_name || 'Unassigned'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {task.comments && task.comments.length > 0 && (
                          <span className="flex items-center gap-0.5 text-slate-400">
                            <MessageSquare className="w-3 h-3" /> {task.comments.length}
                          </span>
                        )}
                        {task.due_date && (
                          <span className="font-mono text-slate-500">{task.due_date}</span>
                        )}
                      </div>
                    </div>

                    {/* Status quick mover */}
                    <div
                      className="pt-1 flex gap-1 justify-end"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={task.status}
                        onChange={(e) =>
                          updateStatusMutation.mutate({
                            taskId: task.id,
                            newStatus: e.target.value as TaskStatus,
                          })
                        }
                        className="text-[10px] bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-slate-300 focus:outline-none"
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="BLOCKED">Blocked</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Create New Task</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Task Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Implement WebSocket reconnection handler"
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Task details and acceptance criteria..."
                  className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300">Assign Member</label>
                  <select
                    value={assignedUserId}
                    onChange={(e) => setAssignedUserId(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.user?.full_name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">Target Milestone</label>
                  <select
                    value={milestoneId}
                    onChange={(e) => setMilestoneId(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none"
                  >
                    <option value="">No Milestone Linked</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none"
                  />
                </div>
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
                disabled={!title.trim() || createTaskMutation.isPending}
                onClick={() => createTaskMutation.mutate()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {createTaskMutation.isPending ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Comments & Details Drawer */}
      {selectedTask && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getPriorityBadge(selectedTask.priority)}`}>
                  {selectedTask.priority}
                </span>
                <h3 className="text-base font-bold text-white mt-1">{selectedTask.title}</h3>
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedTask.description && (
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800">
                {selectedTask.description}
              </p>
            )}

            {/* Comments list */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-semibold text-white font-mono uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-brand-400" /> Discussion ({selectedTask.comments?.length || 0})
              </h4>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedTask.comments && selectedTask.comments.length > 0 ? (
                  selectedTask.comments.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-1">
                        <span className="font-semibold text-brand-300">{c.user?.full_name}</span>
                        <span>{new Date(c.created_at).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-300">{c.content}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No comments yet. Start the discussion below.</p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment or status update..."
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commentMutation.mutate();
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={!newComment.trim() || commentMutation.isPending}
                  onClick={() => commentMutation.mutate()}
                  className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
