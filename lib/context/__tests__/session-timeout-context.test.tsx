import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  SessionTimeoutContextProvider,
  useSessionTimeoutContext,
} from '../session-timeout-context';

vi.mock('@/lib/store/auth-store', () => ({
  useAuthStore: vi.fn(() => ({
    isAuthenticated: false,
    logout: vi.fn(),
  })),
}));

vi.mock('@/src/infrastructure/di/container', () => ({
  authRepository: {
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    refreshSession: vi.fn(),
    getCurrentSession: vi.fn(),
  },
  betRepository: {
    placeBet: vi.fn(),
    placeMultipleBets: vi.fn(),
    getUserBetsForRound: vi.fn(),
    getGameSettings: vi.fn(),
    getUserBetHistory: vi.fn(),
  },
}));

function TestConsumer() {
  const { logout } = useSessionTimeoutContext();
  return <button onClick={() => logout()}>Cerrar sesion</button>;
}

describe('SessionTimeoutContextProvider', () => {
  it('renderiza sin errores', () => {
    render(
      <SessionTimeoutContextProvider>
        <TestConsumer />
      </SessionTimeoutContextProvider>,
    );

    expect(screen.getByText('Cerrar sesion')).toBeDefined();
  });
});
