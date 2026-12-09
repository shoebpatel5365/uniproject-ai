import { apiClient } from '../api/client';
import { Milestone } from '../types';

export const milestoneService = {
  listMilestones: async (projectId: string): Promise<Milestone[]> => {
    const res = await apiClient.get<Milestone[]>(`/projects/${projectId}/milestones`);
    return res.data;
  },

  createMilestone: async (
    projectId: string,
    data: { title: string; description?: string; planned_date: string }
  ): Promise<Milestone> => {
    const res = await apiClient.post<Milestone>(`/projects/${projectId}/milestones`, data);
    return res.data;
  },

  updateMilestone: async (
    milestoneId: string,
    data: Partial<{
      title: string;
      description: string;
      planned_date: string;
      actual_completion_date: string;
      status: string;
      progress: number;
    }>
  ): Promise<Milestone> => {
    const res = await apiClient.put<Milestone>(`/milestones/${milestoneId}`, data);
    return res.data;
  },
};
