import { create } from 'zustand';
import type { User } from '@/src/domain/entities/User';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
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
      isLoading: false 
    }),

  logout: () => 
    set({ 
      user: null, 
      isAuthenticated: false,
      isLoading: false 
    }),

  setLoading: (loading) => 
    set({ isLoading: loading }),
}));
