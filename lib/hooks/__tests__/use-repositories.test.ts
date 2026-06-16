import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUserRepository, useBetRepository } from '../use-repositories';

const mockAuthRepository = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  resetPassword: vi.fn(),
  updatePassword: vi.fn(),
  refreshSession: vi.fn(),
  getCurrentSession: vi.fn(),
}));

const mockBetRepository = vi.hoisted(() => ({
  placeBet: vi.fn(),
  placeMultipleBets: vi.fn(),
  getUserBetsForRound: vi.fn(),
  getGameSettings: vi.fn(),
  getUserBetHistory: vi.fn(),
}));

vi.mock('@/src/infrastructure/di/container', () => ({
  authRepository: mockAuthRepository,
  betRepository: mockBetRepository,
}));

describe('useUserRepository', () => {
  it('retorna IAuthRepository con metodos esperados', () => {
    const { result } = renderHook(() => useUserRepository());

    expect(result.current.signInWithPassword).toBeDefined();
    expect(result.current.signUp).toBeDefined();
    expect(result.current.signOut).toBeDefined();
    expect(result.current.resetPassword).toBeDefined();
    expect(result.current.updatePassword).toBeDefined();
    expect(result.current.refreshSession).toBeDefined();
    expect(result.current.getCurrentSession).toBeDefined();
  });

  it('retorna el mock de authRepository', () => {
    const { result } = renderHook(() => useUserRepository());

    expect(result.current).toBe(mockAuthRepository);
  });
});

describe('useBetRepository', () => {
  it('retorna IBetRepository con metodos esperados', () => {
    const { result } = renderHook(() => useBetRepository());

    expect(result.current.placeBet).toBeDefined();
    expect(result.current.placeMultipleBets).toBeDefined();
    expect(result.current.getUserBetsForRound).toBeDefined();
    expect(result.current.getGameSettings).toBeDefined();
    expect(result.current.getUserBetHistory).toBeDefined();
  });

  it('retorna el mock de betRepository', () => {
    const { result } = renderHook(() => useBetRepository());

    expect(result.current).toBe(mockBetRepository);
  });
});
