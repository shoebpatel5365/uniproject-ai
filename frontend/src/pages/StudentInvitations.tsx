import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MailCheck, Check, X, Clock, AlertCircle, FolderGit2, User as UserIcon } from 'lucide-react';
import { projectService } from '../services/projectService';
import { ProjectInvitation } from '../types';

export const StudentInvitations: React.FC = () => {
  const queryClient = useQueryClient();
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const { data: invitations = [], isLoading } = useQuery({
    queryKey: ['my-invitations'],
    queryFn: projectService.listMyInvitations,
  });

  const respondMutation = useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) => {
      return projectService.respondInvitation(id, accept);
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      setActionMessage(
        variables.accept
          ? 'You have successfully joined the project group!'
          : 'You declined the invitation.'
      );
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
            COLLABORATION & TEAMS
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Project Team Invitations</h1>
        <p className="text-xs text-slate-400 mt-1 max-w-xl">
          Review and respond to invitations from student peers to join capstone project groups.
        </p>
      </div>

      {actionMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300 flex items-center justify-between">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-400 hover:text-white font-mono">
            Dismiss
          </button>
        </div>
      )}

      {/* Invitations List */}
      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : invitations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-12 text-center">
          <MailCheck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-slate-300">No pending invitations</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            When another student team leader invites you to their project, invitations will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {invitations.map((inv: ProjectInvitation) => {
            const isPending = inv.status === 'PENDING';

            return (
              <div
                key={inv.id}
                className="rounded-2xl border border-slate-800 bg-slate-950 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                        inv.status === 'PENDING'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : inv.status === 'ACCEPTED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {inv.status}
                    </span>
                    <h3 className="text-sm font-bold text-white">
                      {inv.project?.title || 'Capstone Project'}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-400 flex items-center gap-2">
                    <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      Invited by <strong className="text-slate-200">{inv.invited_by?.full_name || 'Team Leader'}</strong>
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-500 font-mono text-[11px]">
                      {new Date(inv.created_at).toLocaleDateString()}
                    </span>
                  </p>
                </div>

                {isPending && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => respondMutation.mutate({ id: inv.id, accept: true })}
                      disabled={respondMutation.isPending}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>

                    <button
                      onClick={() => respondMutation.mutate({ id: inv.id, accept: false })}
                      disabled={respondMutation.isPending}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
