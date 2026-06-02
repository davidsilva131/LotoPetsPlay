import { create } from 'zustand';
import type { User } from '@/src/domain/entities/User';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  setUser: (user: User | null) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
      isLoading: false,
    }),

  logout: () => {
    // Tokens de Supabase ahora están en cookies httpOnly (manejadas por @supabase/ssr)
    // No necesitamos limpiarlos manualmente - Supabase lo hace automáticamente con signOut()
    if (typeof window !== 'undefined') {
      // Solo limpiar session_start_time/expires_at (timer UI, no son sensibles)
      localStorage.removeItem('session_start_time');
      localStorage.removeItem('session_expires_at');
    }
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  setLoading: (loading) => set({ isLoading: loading }),
}));
