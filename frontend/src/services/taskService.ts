import { apiClient } from '../api/client';
import { Task, TaskComment, TaskPriority, TaskStatus } from '../types';

export const taskService = {
  listTasks: async (
    projectId: string,
    filters?: { status?: string; priority?: string; assigned_user_id?: string }
  ): Promise<Task[]> => {
    const res = await apiClient.get<Task[]>(`/projects/${projectId}/tasks`, { params: filters });
    return res.data;
  },

  createTask: async (
    projectId: string,
    data: {
      title: string;
      description?: string;
      milestone_id?: string;
      assigned_user_id?: string;
      priority?: TaskPriority;
      status?: TaskStatus;
      start_date?: string;
      due_date?: string;
      estimated_hours?: number;
    }
  ): Promise<Task> => {
    const res = await apiClient.post<Task>(`/projects/${projectId}/tasks`, data);
    return res.data;
  },

  updateTask: async (
    taskId: string,
    data: Partial<{
      title: string;
      description: string;
      milestone_id: string;
      assigned_user_id: string;
      priority: TaskPriority;
      status: TaskStatus;
      start_date: string;
      due_date: string;
      completion_date: string;
      estimated_hours: number;
      actual_hours: number;
    }>
  ): Promise<Task> => {
    const res = await apiClient.put<Task>(`/tasks/${taskId}`, data);
    return res.data;
  },

  commentTask: async (taskId: string, content: string): Promise<TaskComment> => {
    const res = await apiClient.post<TaskComment>(`/tasks/${taskId}/comments`, { content });
    return res.data;
  },
};
