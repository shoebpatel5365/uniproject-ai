import { apiClient } from '../api/client';
import { Project, ProjectMember, ProjectInvitation, ProjectHealth, ProjectEvent, User, ProjectBroadcastResponse } from '../types';


export const projectService = {
  listProjects: async (): Promise<Project[]> => {
    const res = await apiClient.get<Project[]>('/projects');
    return res.data;
  },

  getProject: async (id: string): Promise<Project> => {
    const res = await apiClient.get<Project>(`/projects/${id}`);
    return res.data;
  },

  getTeam: async (id: string): Promise<ProjectMember[]> => {
    const res = await apiClient.get<ProjectMember[]>(`/projects/${id}/team`);
    return res.data;
  },

  getHealth: async (id: string): Promise<ProjectHealth> => {
    const res = await apiClient.get<ProjectHealth>(`/projects/${id}/health`);
    return res.data;
  },

  getEvents: async (id: string): Promise<ProjectEvent[]> => {
    const res = await apiClient.get<ProjectEvent[]>(`/projects/${id}/events`);
    return res.data;
  },

  listMyInvitations: async (): Promise<ProjectInvitation[]> => {
    const res = await apiClient.get<ProjectInvitation[]>('/projects/invitations/my');
    return res.data;
  },

  searchStudents: async (query?: string): Promise<User[]> => {
    const params = query ? { query } : {};
    const res = await apiClient.get<User[]>('/projects/students/search', { params });
    return res.data;
  },

  listProjectInvitations: async (projectId: string): Promise<ProjectInvitation[]> => {
    const res = await apiClient.get<ProjectInvitation[]>(`/projects/${projectId}/invitations`);
    return res.data;
  },

  inviteMember: async (projectId: string, identifier: string): Promise<ProjectInvitation> => {
    const res = await apiClient.post<ProjectInvitation>(`/projects/${projectId}/invitations`, {
      identifier: identifier.trim(),
    });
    return res.data;
  },

  cancelInvitation: async (projectId: string, invitationId: string): Promise<void> => {
    await apiClient.delete(`/projects/${projectId}/invitations/${invitationId}`);
  },

  respondInvitation: async (invitationId: string, accept: boolean): Promise<ProjectInvitation> => {
    const res = await apiClient.post<ProjectInvitation>(
      `/projects/invitations/${invitationId}/respond?accept=${accept}`
    );
    return res.data;
  },

  addMember: async (
    projectId: string,
    identifier: string,
    role: string = 'MEMBER'
  ): Promise<ProjectMember> => {
    const res = await apiClient.post<ProjectMember>(`/projects/${projectId}/members`, {
      identifier: identifier.trim(),
      role,
    });
    return res.data;
  },

  removeMember: async (projectId: string, memberId: string): Promise<void> => {
    await apiClient.delete(`/projects/${projectId}/members/${memberId}`);
  },

  broadcastReminder: async (
    projectId: string,
    payload: { title: string; message: string; broadcast_type?: string }
  ): Promise<ProjectBroadcastResponse> => {
    const res = await apiClient.post<ProjectBroadcastResponse>(
      `/projects/${projectId}/broadcast`,
      payload
    );
    return res.data;
  },
};


