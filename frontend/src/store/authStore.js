import { create } from 'zustand';
import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
let initialization;

export const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitialized: false,
  setAuth: ({ user, accessToken }) => set({ user, accessToken, isAuthenticated: true, isInitialized: true }),
  clearAuth: () => set({ user: null, accessToken: null, isAuthenticated: false, isInitialized: true }),
  initializeAuth: async () => {
    try {
      if (!initialization) initialization = axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true, timeout: 20000 }).finally(() => { initialization = null; });
      const { data } = await initialization;
      set({ user: data.user, accessToken: data.accessToken, isAuthenticated: true, isInitialized: true });
    } catch {
      set({ user: null, accessToken: null, isAuthenticated: false, isInitialized: true });
    }
  },
}));
