import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  FileText,
  PlusCircle,
  Clock,
  CheckCircle,
  AlertCircle,
  Send,
  History,
  MessageSquare,
} from 'lucide-react';
import { proposalService } from '../services/proposalService';
import { Proposal } from '../types';
import { useAuthStore } from '../stores/authStore';

export const ProposalsPage: React.FC = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);

  const { data: proposals = [], isLoading } = useQuery({
    queryKey: ['proposals'],
    queryFn: proposalService.listProposals,
  });

  const submitMutation = useMutation({
    mutationFn: proposalService.submitProposal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Capstone Proposals</h1>
          <p className="text-xs text-slate-400 mt-1">
            Create, submit, and track the progress of your academic research proposals. Maximum 3 active proposals.
          </p>
        </div>
        {user?.role?.name === 'STUDENT' && (
          <Link
            to="/student/proposals/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition"
          >
            <PlusCircle className="w-4 h-4" /> Create New Proposal
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading proposals...</div>
      ) : proposals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950 p-8 text-center">
          <FileText className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-300">No proposals created yet</p>
          <p className="text-xs text-slate-500 mt-1">Draft your project idea and select a faculty supervisor to review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {proposals.map((prop) => (
            <div
              key={prop.id}
              className="rounded-xl border border-slate-800 bg-slate-950 p-6 shadow-sm flex flex-col md:flex-row justify-between gap-6"
            >
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded font-mono text-[10px] font-semibold ${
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
                  <span className="text-xs text-slate-500 font-mono">
                    Created {new Date(prop.created_at).toLocaleDateString()}
                  </span>
                  {prop.preferred_teacher && (
                    <span className="text-xs text-slate-400">
                      Supervisor: <strong className="text-slate-200">{prop.preferred_teacher.full_name}</strong>
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-white leading-snug">{prop.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{prop.abstract}</p>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {prop.technologies.map((t, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Latest review comment preview if present */}
                {prop.reviews && prop.reviews.length > 0 && (
                  <div className="mt-3 p-3 bg-slate-900/80 rounded-lg border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
                    <MessageSquare className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white">
                        {prop.reviews[0].reviewer?.full_name}:
                      </span>{' '}
                      {prop.reviews[0].comments}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex md:flex-col justify-end gap-2 flex-shrink-0">
                <button
                  onClick={() => setSelectedProposal(prop)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  Full Specification
                </button>

                {user?.role?.name === 'STUDENT' && prop.status === 'DRAFT' && (
                  <button
                    disabled={submitMutation.isPending}
                    onClick={() => submitMutation.mutate(prop.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Submit to Faculty
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Proposal Spec Modal */}
      {selectedProposal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono text-brand-400">PROPOSAL SPECIFICATION</span>
                <h3 className="text-base font-bold text-white">{selectedProposal.title}</h3>
              </div>
              <button
                onClick={() => setSelectedProposal(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <h4 className="font-semibold text-slate-200">Problem Statement</h4>
                <p className="text-slate-400 mt-1 leading-relaxed">{selectedProposal.problem_statement}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-200">Proposed Solution</h4>
                <p className="text-slate-400 mt-1 leading-relaxed">{selectedProposal.proposed_solution}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-200">Objectives</h4>
                <ul className="list-disc list-inside text-slate-400 mt-1 space-y-1">
                  {selectedProposal.objectives.map((o, idx) => (
                    <li key={idx}>{o}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-slate-200">Expected Outcome & Deliverables</h4>
                <p className="text-slate-400 mt-1 leading-relaxed">{selectedProposal.expected_outcome}</p>
              </div>

              {/* Transition history */}
              {selectedProposal.history && selectedProposal.history.length > 0 && (
                <div className="border-t border-slate-800 pt-3">
                  <h4 className="font-semibold text-slate-200 mb-2 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-brand-400" /> Audit Log & Lifecycle History
                  </h4>
                  <div className="space-y-1.5">
                    {selectedProposal.history.map((h) => (
                      <div key={h.id} className="text-[11px] font-mono text-slate-400 flex items-center justify-between bg-slate-950 p-2 rounded border border-slate-800">
                        <span>{h.action} (Status: {h.new_status})</span>
                        <span className="text-slate-500">{new Date(h.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedProposal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
