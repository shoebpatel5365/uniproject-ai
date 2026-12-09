import { apiClient } from '../api/client';
import { SystemStats, User, Department, AcademicYear, AuditLogResponse } from '../types';

interface CreateUserPayload {
  full_name: string;
  email: string;
  password: string;
  role: string;
  department_id?: string;
}

export const adminService = {
  getStats: async (): Promise<SystemStats> => {
    const res = await apiClient.get<SystemStats>('/admin/stats');
    return res.data;
  },

  listUsers: async (role?: string, search?: string): Promise<User[]> => {
    const params: Record<string, string> = {};
    if (role) params.role = role;
    if (search) params.search = search;
    const res = await apiClient.get<User[]>('/admin/users', { params });
    return res.data;
  },

  createUser: async (payload: CreateUserPayload): Promise<User> => {
    const res = await apiClient.post<User>('/admin/users', payload);
    return res.data;
  },

  updateUserRole: async (userId: string, role: string): Promise<User> => {
    const res = await apiClient.patch<User>(`/admin/users/${userId}/role`, { role });
    return res.data;
  },

  updateUserStatus: async (userId: string, is_active: boolean): Promise<User> => {
    const res = await apiClient.patch<User>(`/admin/users/${userId}/status`, { is_active });
    return res.data;
  },

  deleteUser: async (userId: string): Promise<void> => {
    await apiClient.delete(`/admin/users/${userId}`);
  },

  listDepartments: async (): Promise<Department[]> => {
    const res = await apiClient.get<Department[]>('/admin/departments');
    return res.data;
  },

  createDepartment: async (name: string, code: string): Promise<Department> => {
    const res = await apiClient.post<Department>('/admin/departments', null, {
      params: { name, code },
    });
    return res.data;
  },

  listAcademicYears: async (): Promise<AcademicYear[]> => {
    const res = await apiClient.get<AcademicYear[]>('/admin/academic-years');
    return res.data;
  },

  listAuditLogs: async (limit?: number, resource_type?: string): Promise<AuditLogResponse[]> => {
    const params: Record<string, string | number> = {};
    if (limit) params.limit = limit;
    if (resource_type) params.resource_type = resource_type;
    const res = await apiClient.get<AuditLogResponse[]>('/admin/audit-logs', { params });
    return res.data;
  },
};
