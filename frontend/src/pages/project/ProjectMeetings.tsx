import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Video,
  Calendar,
  Clock,
  MapPin,
  Plus,
  X,
  CheckCircle2,
  ListTodo,
  FileText,
  User as UserIcon,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { meetingService } from '../../services/meetingService';
import { projectService } from '../../services/projectService';
import { Meeting } from '../../types';

export const ProjectMeetings: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [expandedMeetingId, setExpandedMeetingId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [location, setLocation] = useState('Room 402 / Google Meet');
  const [agenda, setAgenda] = useState('');

  // Note & Action Item states
  const [newNote, setNewNote] = useState('');
  const [newActionItem, setNewActionItem] = useState('');
  const [actionAssignee, setActionAssignee] = useState('');

  const { data: meetings = [], isLoading } = useQuery({
    queryKey: ['project-meetings', projectId],
    queryFn: () => meetingService.listMeetings(projectId!),
    enabled: !!projectId,
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: ['project-team', projectId],
    queryFn: () => projectService.getTeam(projectId!),
    enabled: !!projectId,
  });

  const createMeetingMutation = useMutation({
    mutationFn: async () => {
      if (!projectId) return;
      return meetingService.createMeeting(projectId, {
        title,
        date,
        start_time: startTime,
        end_time: endTime,
        location,
        agenda,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-meetings', projectId] });
      setShowScheduleModal(false);
      setTitle('');
      setDate('');
      setAgenda('');
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ meetingId, notes }: { meetingId: string; notes: string }) => {
      return meetingService.addNote(meetingId, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-meetings', projectId] });
      setNewNote('');
    },
  });

  const addActionMutation = useMutation({
    mutationFn: async ({
      meetingId,
      description,
      assignedTo,
    }: {
      meetingId: string;
      description: string;
      assignedTo?: string;
    }) => {
      return meetingService.addActionItem(meetingId, description, assignedTo);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-meetings', projectId] });
      setNewActionItem('');
      setActionAssignee('');
    },
  });

  const toggleExpand = (id: string) => {
    setExpandedMeetingId(expandedMeetingId === id ? null : id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-brand-400" />
            Supervision & Team Sync Meetings
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Log periodic advisor check-ins, record official minutes, and track actionable post-meeting deliverables.
          </p>
        </div>

        <button
          onClick={() => setShowScheduleModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md shadow-brand-500/20 transition"
        >
          <Plus className="w-4 h-4" /> Schedule Meeting
        </button>
      </div>

      {/* Meetings List */}
      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : meetings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-12 text-center">
          <Video className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-slate-300">No meetings logged yet</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Schedule an initial consultation or weekly progress review with your faculty supervisor.
          </p>
          <button
            onClick={() => setShowScheduleModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:underline"
          >
            <Plus className="w-4 h-4" /> Schedule first meeting
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {meetings.map((meeting: Meeting) => {
            const isExpanded = expandedMeetingId === meeting.id;

            return (
              <div
                key={meeting.id}
                className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden transition"
              >
                <div
                  onClick={() => toggleExpand(meeting.id)}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-900/40 transition"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20 font-semibold">
                        {meeting.status}
                      </span>
                      <h4 className="text-sm font-bold text-white">{meeting.title}</h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {meeting.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {meeting.start_time} - {meeting.end_time}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        {meeting.location}
                      </span>
                    </div>

                    {meeting.agenda && (
                      <p className="text-xs text-slate-300 mt-1 line-clamp-1">
                        <span className="text-slate-500 font-medium">Agenda:</span> {meeting.agenda}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                      <span className="text-[11px] text-slate-400 font-mono block">
                        Notes: {meeting.notes?.length || 0}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono block">
                        Action items: {meeting.action_items?.length || 0}
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900 text-slate-400">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details: Notes & Action Items */}
                {isExpanded && (
                  <div className="border-t border-slate-800/80 bg-slate-900/30 p-5 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Meeting Notes */}
                      <div className="space-y-3">
                        <h5 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-brand-400" />
                          Meeting Minutes & Supervisor Notes
                        </h5>

                        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                          {meeting.notes?.length === 0 ? (
                            <p className="text-xs text-slate-500 italic">No notes logged for this session.</p>
                          ) : (
                            meeting.notes?.map((n) => (
                              <div
                                key={n.id}
                                className="p-3 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-300"
                              >
                                <p>{n.notes}</p>
                                <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                                  — {n.author?.full_name || 'Participant'}
                                </span>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add note input */}
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            placeholder="Add meeting discussion note..."
                            className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
                          />
                          <button
                            onClick={() => {
                              if (!newNote.trim()) return;
                              addNoteMutation.mutate({ meetingId: meeting.id, notes: newNote.trim() });
                            }}
                            disabled={!newNote.trim() || addNoteMutation.isPending}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-medium text-white transition"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>

                      {/* Action Items */}
                      <div className="space-y-3">
                        <h5 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <ListTodo className="w-4 h-4 text-emerald-400" />
                          Action Items & Next Steps
                        </h5>

                        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                          {meeting.action_items?.length === 0 ? (
                            <p className="text-xs text-slate-500 italic">No assigned action items.</p>
                          ) : (
                            meeting.action_items?.map((act) => (
                              <div
                                key={act.id}
                                className="p-3 rounded-xl border border-slate-800 bg-slate-950 text-xs flex items-start gap-2.5"
                              >
                                <CheckCircle2
                                  className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                                    act.is_completed ? 'text-emerald-400' : 'text-slate-600'
                                  }`}
                                />
                                <div>
                                  <p
                                    className={`${
                                      act.is_completed ? 'line-through text-slate-500' : 'text-slate-200'
                                    }`}
                                  >
                                    {act.description}
                                  </p>
                                  {act.assigned_to && (
                                    <span className="text-[10px] text-brand-400 font-mono mt-0.5 block">
                                      Assigned: {act.assigned_to.full_name}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add action item inputs */}
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={newActionItem}
                            onChange={(e) => setNewActionItem(e.target.value)}
                            placeholder="Describe required deliverable..."
                            className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <select
                              value={actionAssignee}
                              onChange={(e) => setActionAssignee(e.target.value)}
                              className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-brand-500 focus:outline-none"
                            >
                              <option value="">Assign To (Optional)</option>
                              {teamMembers.map((m) => (
                                <option key={m.user_id} value={m.user_id}>
                                  {m.user?.full_name} ({m.role})
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => {
                                if (!newActionItem.trim()) return;
                                addActionMutation.mutate({
                                  meetingId: meeting.id,
                                  description: newActionItem.trim(),
                                  assignedTo: actionAssignee || undefined,
                                });
                              }}
                              disabled={!newActionItem.trim() || addActionMutation.isPending}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-medium text-white transition shadow-sm"
                            >
                              Add Action
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative">
            <button
              onClick={() => setShowScheduleModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
              <Video className="w-5 h-5 text-brand-400" />
              Schedule Advisor Consultation
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Coordinate synchronization with project supervisors and student team members.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMeetingMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Meeting Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Sprint 2 Progress & Architecture Review"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location / Video Link</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Room 402 or https://meet.google.com/..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Meeting Agenda</label>
                <textarea
                  rows={2}
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  placeholder="Items to discuss, demo, or review..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMeetingMutation.isPending}
                  className="px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-brand-500/20"
                >
                  {createMeetingMutation.isPending ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
