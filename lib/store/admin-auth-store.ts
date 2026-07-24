import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminAuthState {
  adminId: string | null;
  adminEmail: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  mfaChallengeId: string | null;
  mfaFactorId: string | null;

  setAuthenticated: (adminId: string, email: string) => void;
  setMfaChallenge: (challengeId: string, factorId: string) => void;
  clearMfaChallenge: () => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

/**
 * Zustand store separado para autenticación de administrador.
 * NO se mezcla con useAuthStore (usuarios regulares).
 */
export const useAdminAuthStore = create<AdminAuthState>()(
  persist(
    (set) => ({
      adminId: null,
      adminEmail: null,
      isAuthenticated: false,
      isLoading: false,
      mfaChallengeId: null,
      mfaFactorId: null,

      setAuthenticated: (adminId, email) =>
        set({
          adminId,
          adminEmail: email,
          isAuthenticated: true,
          isLoading: false,
          mfaChallengeId: null,
          mfaFactorId: null,
        }),

      setMfaChallenge: (challengeId, factorId) =>
        set({
          mfaChallengeId: challengeId,
          mfaFactorId: factorId,
        }),

      clearMfaChallenge: () =>
        set({
          mfaChallengeId: null,
          mfaFactorId: null,
        }),

      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('admin-auth-storage');
        }
        set({
          adminId: null,
          adminEmail: null,
          isAuthenticated: false,
          isLoading: false,
          mfaChallengeId: null,
          mfaFactorId: null,
        });
      },

      setLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'admin-auth-storage',
      partialize: (state) => ({
        adminId: state.adminId,
        adminEmail: state.adminEmail,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
