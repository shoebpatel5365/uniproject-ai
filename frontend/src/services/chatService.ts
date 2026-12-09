import { apiClient } from '../api/client';
import { Conversation, Message } from '../types';

export const chatService = {
  getProjectConversation: async (projectId: string): Promise<Conversation> => {
    const res = await apiClient.get<Conversation>(`/projects/${projectId}/conversations`);
    return res.data;
  },

  listMessages: async (conversationId: string): Promise<Message[]> => {
    const res = await apiClient.get<Message[]>(`/conversations/${conversationId}/messages`);
    return res.data;
  },

  sendMessage: async (conversationId: string, content: string): Promise<Message> => {
    const res = await apiClient.post<Message>(`/conversations/${conversationId}/messages`, {
      content,
    });
    return res.data;
  },
};
