import { apiClient } from '../api/client';
import { AIChatResponse, AIInsight } from '../types';

export const aiService = {
  askAssistant: async (
    projectId: string,
    question: string,
    sessionId?: string
  ): Promise<AIChatResponse> => {
    const res = await apiClient.post<AIChatResponse>(`/projects/${projectId}/ai/chat`, {
      question,
      session_id: sessionId,
    });
    return res.data;
  },

  getInsights: async (projectId: string): Promise<AIInsight[]> => {
    const res = await apiClient.get<AIInsight[]>(`/projects/${projectId}/ai/insights`);
    return res.data;
  },

  refreshInsights: async (projectId: string): Promise<AIInsight[]> => {
    const res = await apiClient.post<AIInsight[]>(`/projects/${projectId}/ai/insights/refresh`);
    return res.data;
  },

  askGlobalCopilot: async (
    message: string,
    history?: { role: string; content: string }[]
  ): Promise<{
    reply: string;
    suggested_actions?: { label: string; query: string }[];
    timestamp: string;
  }> => {
    const res = await apiClient.post('/ai/copilot', { message, history });
    return res.data;
  },
};
