import { apiClient } from '../api/client';
import { Proposal } from '../types';

export const proposalService = {
  listProposals: async (): Promise<Proposal[]> => {
    const res = await apiClient.get<Proposal[]>('/proposals');
    return res.data;
  },

  getProposal: async (id: string): Promise<Proposal> => {
    const res = await apiClient.get<Proposal>(`/proposals/${id}`);
    return res.data;
  },

  createProposal: async (data: {
    title: string;
    abstract: string;
    problem_statement: string;
    proposed_solution: string;
    objectives: string[];
    technologies: string[];
    expected_outcome: string;
    innovation?: string;
    estimated_duration?: string;
    required_resources?: string;
    category?: string;
    department_id?: string;
    preferred_teacher_id?: string;
    alternative_teacher_id?: string;
  }): Promise<Proposal> => {
    const res = await apiClient.post<Proposal>('/proposals', data);
    return res.data;
  },

  submitProposal: async (id: string): Promise<Proposal> => {
    const res = await apiClient.post<Proposal>(`/proposals/${id}/submit`);
    return res.data;
  },

  reviewProposal: async (
    id: string,
    decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUESTED',
    comments: string
  ): Promise<Proposal> => {
    const res = await apiClient.post<Proposal>(`/proposals/${id}/review`, { decision, comments });
    return res.data;
  },

  claimSupervision: async (id: string): Promise<Proposal> => {
    const res = await apiClient.post<Proposal>(`/proposals/${id}/claim`);
    return res.data;
  },
};
