import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useUserStats } from '../use-user-stats';

const mockGetUserStats = vi.fn();

vi.mock('@/src/infrastructure/di/container', () => ({
  userStatsRepository: { getUserStats: (...args: unknown[]) => mockGetUserStats(...args) },
}));

vi.mock('../use-online-users', () => ({
  useOnlineUsers: vi.fn(() => ({ onlineCount: 42 })),
}));

describe('useUserStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUserStats.mockResolvedValue({
      onlineUsers: 42,
      totalUsers: 1500,
      lastUpdated: new Date(),
    });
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
    expect(mockGetUserStats).toHaveBeenCalledTimes(1);
  });
});
