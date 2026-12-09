import { apiClient } from '../api/client';
import { TokenResponse, User } from '../types';

export const authService = {
  login: async (email: string, password: string, expectedRole?: string): Promise<TokenResponse> => {
    const payload: { email: string; password: string; expected_role?: string } = { email, password };
    if (expectedRole) {
      payload.expected_role = expectedRole;
    }
    const res = await apiClient.post<TokenResponse>('/auth/login', payload);
    return res.data;
  },

  checkEmail: async (email: string): Promise<{
    exists: boolean;
    email: string;
    role?: string | null;
    full_name?: string | null;
    suggested_portal?: string | null;
    message: string;
  }> => {
    const res = await apiClient.post('/auth/check-email', { email });
    return res.data;
  },


  register: async (payload: {
    email: string;
    password: string;
    full_name: string;
    role: string;
    department_id?: string;
    student_id_number?: string;
    faculty_id_number?: string;
    designation?: string;
  }): Promise<TokenResponse> => {
    const res = await apiClient.post<TokenResponse>('/auth/register', payload);
    return res.data;
  },

  getMe: async (): Promise<User> => {
    const res = await apiClient.get<User>('/auth/me');
    return res.data;
  },

  changePassword: async (old_password: string, new_password: string): Promise<{ message: string }> => {
    const res = await apiClient.post('/auth/change-password', { old_password, new_password });
    return res.data;
  },

  updateProfile: async (payload: { full_name?: string; phone?: string; bio?: string }): Promise<User> => {
    const res = await apiClient.patch<User>('/auth/me', payload);
    return res.data;
  },

  forgotPassword: async (email: string): Promise<{ message: string; reset_token: string; expires_in: string }> => {
    const res = await apiClient.post('/auth/forgot-password', { email });
    return res.data;
  },

  resetPassword: async (token: string, new_password: string): Promise<{ message: string }> => {
    const res = await apiClient.post('/auth/reset-password', { token, new_password });
    return res.data;
  },

  listTeachers: async (): Promise<User[]> => {
    const res = await apiClient.get<User[]>('/auth/teachers');
    return res.data;
  },
};
