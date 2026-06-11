import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/src/domain/entities/User';
import type { Currency } from '@/lib/utils/currency';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeCurrency: Currency;

  setUser: (user: User | null) => void;
  setAccessToken: (token: string | null) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  setActiveCurrency: (currency: Currency) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: true,
      activeCurrency: 'VES',

      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
          isLoading: false,
        }),

      setAccessToken: (token) => set({ accessToken: token }),

      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('session_start_time');
          localStorage.removeItem('session_expires_at');
          localStorage.removeItem('auth_logs');
        }
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      setLoading: (loading) => set({ isLoading: loading }),

      setActiveCurrency: (currency) => set({ activeCurrency: currency }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ activeCurrency: state.activeCurrency }),
    },
  ),
);
