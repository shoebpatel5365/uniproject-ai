import { apiClient } from '../api/client';
import { WeeklyUpdate, WeeklyUpdateComment } from '../types';

export const updateService = {
  listReports: async (projectId: string): Promise<WeeklyUpdate[]> => {
    const res = await apiClient.get<WeeklyUpdate[]>(`/projects/${projectId}/weekly-reports`);
    return res.data;
  },

  getReport: async (reportId: string): Promise<WeeklyUpdate> => {
    const res = await apiClient.get<WeeklyUpdate>(`/weekly-reports/${reportId}`);
    return res.data;
  },

  submitReport: async (
    projectId: string,
    data: {
      week_number: number;
      completed_work: string;
      current_work: string;
      problems?: string;
      blockers?: string;
      next_week_plan: string;
      evidence?: string;
      notes?: string;
    }
  ): Promise<WeeklyUpdate> => {
    const res = await apiClient.post<WeeklyUpdate>(`/projects/${projectId}/weekly-reports`, data);
    return res.data;
  },

  reviewReport: async (
    reportId: string,
    decision: 'APPROVED' | 'CHANGES_REQUESTED',
    comment: string
  ): Promise<WeeklyUpdate> => {
    const res = await apiClient.post<WeeklyUpdate>(`/weekly-reports/${reportId}/review`, {
      decision,
      comment,
    });
    return res.data;
  },

  commentReport: async (reportId: string, comment: string): Promise<WeeklyUpdateComment> => {
    const res = await apiClient.post<WeeklyUpdateComment>(`/weekly-reports/${reportId}/comments`, {
      comment,
    });
    return res.data;
  },
};
