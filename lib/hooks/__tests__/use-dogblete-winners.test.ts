import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useDogbleteWinners } from '../use-dogblete-winners';
import type { IDogbleteWinnerRepository } from '@/src/domain/repositories/IDogbleteWinnerRepository';
import type { DogbleteWinner } from '@/src/domain/entities/DogbleteWinner';

const mockGetLatestWinners = vi.fn();

const mockRepository: IDogbleteWinnerRepository = {
  getLatestWinners: mockGetLatestWinners,
};

describe('useDogbleteWinners', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna ganadores al montar', async () => {
    const winners: DogbleteWinner[] = [
      {
        id: 'winner-1',
        poolId: 'pool-1',
        userId: 'user-1',
        roundId: 'round-1',
        betAmount: 10,
        currency: 'USD',
        normalPayout: 1000,
        poolShareAmount: 500,
        poolShareCurrency: 'USD',
        totalPayout: 1500,
        createdAt: new Date('2026-06-13T20:00:00Z'),
      },
    ];
    mockGetLatestWinners.mockResolvedValue(winners);

    const { result } = renderHook(() => useDogbleteWinners(10, mockRepository));

    await waitFor(() => {
      expect(mockGetLatestWinners).toHaveBeenCalledWith(10);
      expect(result.current.winners).toHaveLength(1);
      expect(result.current.winners[0]?.totalPayout).toBe(1500);
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('maneja error retornando lista vacía', async () => {
    mockGetLatestWinners.mockRejectedValue(new Error('fail'));

    const { result } = renderHook(() => useDogbleteWinners(10, mockRepository));

    await waitFor(() => {
      expect(result.current.winners).toEqual([]);
      expect(result.current.isLoading).toBe(false);
    });
  });
});
