import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useUserStats } from '../use-user-stats';

const mockFetch = vi.fn();

vi.mock('../use-online-users', () => ({
  useOnlineUsers: vi.fn(() => ({ onlineCount: 42 })),
}));

describe('useUserStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = mockFetch;
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ totalUsers: 1500 }),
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
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith('/api/stats');
  });

  it('maneja error del fetch', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useUserStats());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.totalUsers).toBe(0);
  });
});
