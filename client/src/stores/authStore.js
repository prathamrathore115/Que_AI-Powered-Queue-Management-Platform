import { create } from 'zustand';
import api from '@/lib/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  isInitialized: false,

  // Initialize auth state by fetching current user
  init: async () => {
    try {
      const response = await api.get('/users/me');
      set({
        user: response.data,
        isAuthenticated: true,
        isLoading: false,
        isInitialized: true,
      });
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: true,
      });
    }
  },

  // Login
  login: async ({ email, password, rememberMe }) => {
    set({ isLoading: true });
    try {
      const response = await api.post('/auth/login', { email, password, rememberMe });
      const user = response.data.user;
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
      return { success: true, user };
    } catch (err) {
      set({ isLoading: false });
      const message = err.response?.data?.error?.message || err.message || 'Login failed';
      return { success: false, error: message };
    }
  },

  // Register
  register: async (payload) => {
    set({ isLoading: true });
    try {
      const response = await api.post('/auth/register', payload);
      const user = response.data.user;
      set({
        user,
        isAuthenticated: false, // Email verification pending
        isLoading: false,
      });
      return { success: true, user };
    } catch (err) {
      set({ isLoading: false });
      const message = err.response?.data?.error?.message || err.message || 'Registration failed';
      const fieldErrors = err.response?.data?.error?.fieldErrors || null;
      return { success: false, error: message, fieldErrors };
    }
  },

  // Logout
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      set({
        user: null,
        isAuthenticated: false,
      });
    }
  },

  // Update current user profile in store
  updateUser: (updates) => {
    const currentUser = get().user;
    if (currentUser) {
      set({ user: { ...currentUser, ...updates } });
    }
  },

  // Refresh user data from API
  refreshUser: async () => {
    try {
      const response = await api.get('/users/me');
      set({ user: response.data, isAuthenticated: true });
    } catch {
      // Don't modify auth state on background refresh failure
    }
  },
}));
