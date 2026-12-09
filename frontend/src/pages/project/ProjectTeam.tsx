import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, UserPlus, Shield, Check, AlertCircle, Search, Mail, Trash2, Clock, CheckCircle2, UserCheck, Send, UserMinus } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectService } from '../../services/projectService';
import { Project, User, ProjectInvitation, ProjectMember } from '../../types';
import { useAuthStore } from '../../stores/authStore';

export const ProjectTeam: React.FC = () => {
  const { project } = useOutletContext<{ project: Project }>();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [identifierInput, setIdentifierInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);

  // Live team query to ensure instant reactivity
  const { data: teamMembers = project.members, isLoading: loadingTeam } = useQuery({
    queryKey: ['project-team', project.id],
    queryFn: () => projectService.getTeam(project.id),
    initialData: project.members,
    staleTime: 2000,
  });

  // Live student search query
  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ['student-search', searchQuery],
    queryFn: () => projectService.searchStudents(searchQuery),
    enabled: searchQuery.trim().length >= 2,
    staleTime: 5000,
  });

  // Project sent invitations query
  const { data: projectInvitations = [], isLoading: isLoadingInvs } = useQuery({
    queryKey: ['project-invitations', project.id],
    queryFn: () => projectService.listProjectInvitations(project.id),
    staleTime: 3000,
  });

  // Direct Add Mutation (Instant addition to team)
  const addMemberMutation = useMutation({
    mutationFn: (target: string) => projectService.addMember(project.id, target),
    onSuccess: (newMember) => {
      toast.success(`${newMember.user?.full_name || 'Student'} added directly to the team!`);
      setIdentifierInput('');
      setSearchQuery('');
      setSelectedStudent(null);
      queryClient.invalidateQueries({ queryKey: ['project-team', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project-invitations', project.id] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to add team member.';
      toast.error(msg);
    },
  });

  // Invite mutation (Formal invitation flow)
  const inviteMutation = useMutation({
    mutationFn: (target: string) => projectService.inviteMember(project.id, target),
    onSuccess: (data) => {
      toast.success(`Invitation sent to ${data.student?.full_name || 'student'}!`);
      setIdentifierInput('');
      setSearchQuery('');
      setSelectedStudent(null);
      queryClient.invalidateQueries({ queryKey: ['project-invitations', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project', project.id] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to send invitation.';
      toast.error(msg);
    },
  });

  // Remove member mutation
  const removeMemberMutation = useMutation({
    mutationFn: (memberId: string) => projectService.removeMember(project.id, memberId),
    onSuccess: () => {
      toast.success('Member removed from project team');
      queryClient.invalidateQueries({ queryKey: ['project-team', project.id] });
      queryClient.invalidateQueries({ queryKey: ['project', project.id] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    },
  });

  // Cancel invitation mutation
  const cancelMutation = useMutation({
    mutationFn: (invId: string) => projectService.cancelInvitation(project.id, invId),
    onSuccess: () => {
      toast.success('Invitation revoked successfully');
      queryClient.invalidateQueries({ queryKey: ['project-invitations', project.id] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to revoke invitation');
    },
  });

  const isLeaderOrTeacher =
    user?.id === project.teacher_id ||
    project.group?.leader_id === user?.id ||
    teamMembers.some((m) => m.user_id === user?.id && m.role.toUpperCase() in ['LEADER', 'SUPERVISOR']) ||
    user?.role?.name === 'ADMIN';

  const handleDirectAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const target = selectedStudent ? selectedStudent.email : identifierInput.trim();
    if (!target) {
      toast.error('Please enter a student email or roll number');
      return;
    }
    addMemberMutation.mutate(target);
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const target = selectedStudent ? selectedStudent.email : identifierInput.trim();
    if (!target) {
      toast.error('Please enter a student email or roll number');
      return;
    }
    inviteMutation.mutate(target);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Team Roster & Pending Invitations (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Members Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-400" />
                Active Team Roster ({teamMembers.length})
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                Group: <strong className="text-slate-200">{project.group?.name || 'Project Team'}</strong>
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
              <table className="min-w-full divide-y divide-slate-800 text-xs">
                <thead className="bg-slate-900/60 font-mono text-slate-400">
                  <tr>
                    <th className="px-4 py-3 text-left">Member</th>
                    <th className="px-4 py-3 text-left">Roll / ID Number</th>
                    <th className="px-4 py-3 text-left">Project Role</th>
                    <th className="px-4 py-3 text-left">Joined</th>
                    {isLeaderOrTeacher && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {teamMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-900/40 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-brand-400">
                            {m.user?.full_name ? m.user.full_name[0] : 'U'}
                          </div>
                          <div>
                            <div className="font-semibold text-white flex items-center gap-1.5">
                              {m.user?.full_name}
                              {m.user_id === user?.id && (
                                <span className="text-[10px] text-slate-500 font-mono">(You)</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">{m.user?.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        {m.user?.student_profile?.student_id_number || m.user?.teacher_profile?.faculty_id_number || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                            m.role.toUpperCase() === 'SUPERVISOR'
                              ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                              : m.role.toUpperCase() === 'LEADER'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-brand-500/10 text-brand-400 border border-brand-500/20'
                          }`}
                        >
                          {m.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono">
                        {new Date(m.joined_at).toLocaleDateString()}
                      </td>
                      {isLeaderOrTeacher && (
                        <td className="px-4 py-3 text-right">
                          {m.role.toUpperCase() !== 'LEADER' && m.role.toUpperCase() !== 'SUPERVISOR' && (
                            <button
                              type="button"
                              disabled={removeMemberMutation.isPending}
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to remove ${m.user?.full_name || 'this member'} from the team?`)) {
                                  removeMemberMutation.mutate(m.id);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-400 transition"
                              title="Remove member from team"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pending Invitations Sent Table */}
          {projectInvitations.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Team Invitations Log ({projectInvitations.length})
              </h3>

              <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
                <table className="min-w-full divide-y divide-slate-800 text-xs">
                  <thead className="bg-slate-900/60 font-mono text-slate-400">
                    <tr>
                      <th className="px-4 py-3 text-left">Invited Student</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-left">Date Sent</th>
                      {isLeaderOrTeacher && <th className="px-4 py-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {projectInvitations.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-900/40">
                        <td className="px-4 py-3">
                          <div className="font-medium text-white">{inv.student?.full_name || 'Student'}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{inv.student?.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                              inv.status === 'ACCEPTED'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : inv.status === 'REJECTED'
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-mono">
                          {new Date(inv.created_at).toLocaleDateString()}
                        </td>
                        {isLeaderOrTeacher && (
                          <td className="px-4 py-3 text-right">
                            {inv.status === 'PENDING' && (
                              <button
                                type="button"
                                disabled={cancelMutation.isPending}
                                onClick={() => cancelMutation.mutate(inv.id)}
                                className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Revoke
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Add / Invite Member Card (1 col) */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-brand-400" />
            Add Team Members
          </h3>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 shadow-sm space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Add your group partners to this project. Search by <strong>name</strong>, or type their registered <strong>email address</strong> or <strong>roll number</strong>.
            </p>

            {isLeaderOrTeacher ? (
              <div className="space-y-4">
                {/* Search Student Directory */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Search Student Directory
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Search className="h-3.5 w-3.5" />
                    </div>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Type student name (e.g. Rahul, Alice...)"
                      className="w-full text-xs bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>

                  {/* Search Results Dropdown */}
                  {searchQuery.trim().length >= 2 && (
                    <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900 divide-y divide-slate-800/80 shadow-lg">
                      {isSearching ? (
                        <div className="p-3 text-center text-[11px] text-slate-400">Searching directory...</div>
                      ) : searchResults.length === 0 ? (
                        <div className="p-3 text-center text-[11px] text-slate-500">No students found matching "{searchQuery}"</div>
                      ) : (
                        searchResults.map((s) => {
                          const isAlreadyMember = teamMembers.some((m) => m.user_id === s.id);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              disabled={isAlreadyMember}
                              onClick={() => {
                                setSelectedStudent(s);
                                setIdentifierInput(s.email);
                                setSearchQuery('');
                              }}
                              className={`w-full text-left p-2.5 transition flex items-center justify-between text-xs ${
                                isAlreadyMember
                                  ? 'opacity-40 cursor-not-allowed bg-slate-950/40'
                                  : 'hover:bg-slate-800/80 text-slate-300'
                              }`}
                            >
                              <div>
                                <div className="font-semibold text-white">{s.full_name}</div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {s.email} {s.student_profile?.student_id_number && `• ${s.student_profile.student_id_number}`}
                                </div>
                              </div>
                              {isAlreadyMember ? (
                                <span className="text-[10px] text-emerald-400 font-mono">In Team</span>
                              ) : (
                                <span className="text-[10px] text-brand-400 font-semibold">Select →</span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Selected Student Banner */}
                {selectedStudent && (
                  <div className="p-3 rounded-lg bg-brand-500/10 border border-brand-500/30 text-xs flex items-center justify-between animate-in fade-in">
                    <div>
                      <div className="font-bold text-brand-300">{selectedStudent.full_name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {selectedStudent.email} {selectedStudent.student_profile?.student_id_number && `(${selectedStudent.student_profile.student_id_number})`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudent(null);
                        setIdentifierInput('');
                      }}
                      className="text-slate-400 hover:text-white text-xs px-2 py-1"
                    >
                      ✕ Clear
                    </button>
                  </div>
                )}

                {/* Direct Email / Roll Number Input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Student Email or Roll Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Mail className="h-3.5 w-3.5" />
                    </div>
                    <input
                      type="text"
                      value={identifierInput}
                      onChange={(e) => {
                        setIdentifierInput(e.target.value);
                        setSelectedStudent(null);
                      }}
                      placeholder="e.g. rahul.sharma@gmail.com or 2024-CS-042"
                      className="w-full text-xs bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                </div>

                {/* Actions: Direct Add vs Formal Invite */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    disabled={addMemberMutation.isPending || (!identifierInput.trim() && !selectedStudent)}
                    onClick={handleDirectAdd}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow-md transition disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {addMemberMutation.isPending ? 'Adding to Team...' : 'Add to Team Directly'}
                  </button>

                  <button
                    type="button"
                    disabled={inviteMutation.isPending || (!identifierInput.trim() && !selectedStudent)}
                    onClick={handleSendInvite}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 rounded-lg text-xs font-medium transition disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5 text-brand-400" />
                    {inviteMutation.isPending ? 'Sending Invite...' : 'Send Invitation Request'}
                  </button>
                  <p className="text-[10px] text-slate-500 text-center">
                    "Add to Team Directly" immediately enrolls the student into this project group.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 leading-relaxed">
                Only the designated <strong>Project Leader</strong> or <strong>Faculty Supervisor</strong> can add members to this group.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectTeam;
