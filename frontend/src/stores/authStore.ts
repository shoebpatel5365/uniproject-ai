import { create } from 'zustand';
import { User, TokenResponse, UserRole } from '../types';
import { apiClient } from '../api/client';

interface AuthState {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: TokenResponse) => void;
  logout: () => void;
  setUser: (user: User) => void;
  fetchMe: () => Promise<User | null>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: JSON.parse(localStorage.getItem('user_data') || 'null'),
  token: localStorage.getItem('access_token'),
  role: (localStorage.getItem('user_role') as UserRole) || null,
  isAuthenticated: !!localStorage.getItem('access_token'),
  isLoading: false,

  login: (data: TokenResponse) => {
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    localStorage.setItem('user_role', data.role);
    set({
      token: data.access_token,
      role: data.role,
      isAuthenticated: true,
    });
    get().fetchMe();
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_data');
    set({
      user: null,
      token: null,
      role: null,
      isAuthenticated: false,
    });
    window.location.href = '/login';
  },

  setUser: (user: User) => {
    localStorage.setItem('user_data', JSON.stringify(user));
    set({ user });
  },

  fetchMe: async () => {
    try {
      set({ isLoading: true });
      const res = await apiClient.get<User>('/auth/me');
      localStorage.setItem('user_data', JSON.stringify(res.data));
      const roleName = res.data.role?.name || null;
      if (roleName) {
        localStorage.setItem('user_role', roleName);
      }
      set({ user: res.data, role: roleName, isLoading: false });
      return res.data;
    } catch (e) {
      set({ isLoading: false });
      return null;
    }
  },
}));
