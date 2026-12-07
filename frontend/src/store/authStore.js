import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  // Временный мок-пользователь, чтобы не застрять на экране логина
  user: { 
    id: 1, 
    displayName: 'Demyan', 
    username: 'demyan_lox', 
    avatar: 'https://i.pravatar.cc/150?img=11' 
  },
  accessToken: 'fake-token',
  isAuthenticated: true, 
  isInitialized: true, // ВАЖНО: Без этого PrivateRoute будет вечно грузиться

  setAuth: ({ user, accessToken }) => set({ 
    user, 
    accessToken, 
    isAuthenticated: true, 
    isInitialized: true 
  }),
  
  clearAuth: () => set({ 
    user: null, 
    accessToken: null, 
    isAuthenticated: false, 
    isInitialized: true 
  }),

  setInitialized: () => set({ isInitialized: true }),
}));