import { create } from 'zustand';
import { authService } from '../services/auth.service';
import { useCreditStore } from './creditStore';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('zeiss_token') || null,
  loading: false,
  initialized: false,

  setAuth: (token, user) => {
    localStorage.setItem('zeiss_token', token);
    set({ token, user, initialized: true });
    if (user && typeof user.credits === 'number') {
      useCreditStore.getState().setCredits(user.credits, user.plan);
    }
  },

  fetchMe: async () => {
    const token = get().token || localStorage.getItem('zeiss_token');
    if (!token) {
      set({ user: null, initialized: true });
      return null;
    }
    try {
      set({ loading: true });
      const { user } = await authService.getMe();
      set({ user, initialized: true, loading: false });
      useCreditStore.getState().setCredits(user.credits, user.plan);
      return user;
    } catch {
      localStorage.removeItem('zeiss_token');
      set({ user: null, token: null, initialized: true, loading: false });
      return null;
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('zeiss_token');
    set({ user: null, token: null });
    useCreditStore.getState().setCredits(0, 'free');
  },
}));
