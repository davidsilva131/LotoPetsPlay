import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useUserStats } from '../use-user-stats';

const mockExecute = vi.fn();

vi.mock('@/src/infrastructure/di/container', () => ({
  getUserStatsUseCase: { execute: (...args: unknown[]) => mockExecute(...args) },
}));

vi.mock('../use-online-users', () => ({
  useOnlineUsers: vi.fn(() => ({ onlineCount: 42 })),
}));

describe('useUserStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExecute.mockResolvedValue({ onlineUsers: 42, totalUsers: 1500, lastUpdated: new Date() });
  });

  it('retorna stats iniciales', () => {
    const { result } = renderHook(() => useUserStats());

    expect(result.current.onlineUsers).toBe(42);
    expect(result.current.totalUsers).toBe(0);
    expect(result.current.isLoading).toBe(true);
  });

  it('carga totalUsers al montar', async () => {
    const { result } = renderHook(() => useUserStats());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.totalUsers).toBe(1500);
    expect(mockExecute).toHaveBeenCalledTimes(1);
  });
});
