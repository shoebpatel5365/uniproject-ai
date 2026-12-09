import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X, Send, ArrowLeft, AlertCircle } from 'lucide-react';
import { proposalService } from '../services/proposalService';
import { authService } from '../services/authService';

export const NewProposalPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [objectives, setObjectives] = useState<string[]>(['Perform literature survey and benchmark analysis']);
  const [newObjective, setNewObjective] = useState('');
  const [technologies, setTechnologies] = useState('Python, FastAPI, PyTorch, React');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [innovation, setInnovation] = useState('');
  const [preferredTeacherId, setPreferredTeacherId] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Load teachers for selection — uses /auth/teachers (accessible by all authenticated users)
  const { data: teachers = [] } = useQuery({
    queryKey: ['teachers'],
    queryFn: () => authService.listTeachers(),
  });

  const addObjective = () => {
    if (newObjective.trim()) {
      setObjectives([...objectives, newObjective.trim()]);
      setNewObjective('');
    }
  };

  const removeObjective = (index: number) => {
    setObjectives(objectives.filter((_, i) => i !== index));
  };

  const createMutation = useMutation({
    mutationFn: proposalService.createProposal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      navigate('/student/proposals');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to submit proposal.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const techList = technologies
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    createMutation.mutate({
      title,
      abstract,
      problem_statement: problemStatement,
      proposed_solution: proposedSolution,
      objectives,
      technologies: techList,
      expected_outcome: expectedOutcome,
      innovation,
      preferred_teacher_id: preferredTeacherId || undefined,
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/student/proposals')}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Proposals
        </button>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 sm:p-8 shadow-xl">
        <h1 className="text-xl font-bold text-white tracking-tight">Draft Capstone Proposal</h1>
        <p className="text-xs text-slate-400 mt-1">
          Fill in all academic fields. After creating a draft, you can review it and formally submit it to your preferred supervisor.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300">Project Title</label>
            <input
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Distributed Consensus Engine for Edge Sensor Networks"
              className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300">
                Faculty Supervisor Selection
              </label>
              <span className="text-[10px] text-amber-400 font-mono">
                Faculty will review and decide which groups to monitor
              </span>
            </div>
            <select
              value={preferredTeacherId}
              onChange={(e) => setPreferredTeacherId(e.target.value)}
              className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">Open to All Faculty Supervisors (Department Pool)</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  Prof. {t.full_name} ({t.teacher_profile?.designation || 'Professor'})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[10px] text-slate-500">
              Your capstone group proposal will be published to the Faculty Pool. Faculty members review and claim the groups they wish to monitor.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">Abstract (Summary)</label>
            <textarea
              rows={3}
              required
              minLength={20}
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              placeholder="Provide a concise 2-3 sentence overview of the research scope and goals..."
              className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300">Problem Statement</label>
              <textarea
                rows={3}
                required
                minLength={20}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What critical challenge or limitation does this project solve?"
                className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300">Proposed Solution</label>
              <textarea
                rows={3}
                required
                minLength={20}
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
                placeholder="Describe your architectural and algorithmic approach..."
                className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Objectives dynamic list */}
          <div>
            <label className="block text-xs font-semibold text-slate-300">Key Project Objectives</label>
            <div className="mt-1 space-y-2">
              {objectives.map((obj, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-800 text-xs">
                  <span className="text-slate-400 font-mono text-[10px]">{idx + 1}.</span>
                  <span className="flex-1 text-slate-200">{obj}</span>
                  <button
                    type="button"
                    onClick={() => removeObjective(idx)}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newObjective}
                  onChange={(e) => setNewObjective(e.target.value)}
                  placeholder="Add target milestone objective..."
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addObjective();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addObjective}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300">Technologies (Comma separated)</label>
              <input
                type="text"
                required
                value={technologies}
                onChange={(e) => setTechnologies(e.target.value)}
                placeholder="e.g. PyTorch, React, PostgreSQL"
                className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300">Expected Outcome / Benchmark</label>
              <input
                type="text"
                required
                value={expectedOutcome}
                onChange={(e) => setExpectedOutcome(e.target.value)}
                placeholder="e.g. Sub-50ms latency with 95% model accuracy"
                className="mt-1 block w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/student/proposals')}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Save Draft Proposal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
