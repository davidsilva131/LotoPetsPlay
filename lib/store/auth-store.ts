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
      localStorage.removeItem('session_start_time');
      localStorage.removeItem('session_expires_at');
      localStorage.removeItem('auth_logs');
    }
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  setLoading: (loading) => set({ isLoading: loading }),
}));
