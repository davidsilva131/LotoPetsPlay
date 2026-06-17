import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useDogbletePool } from '../use-dogblete-pool';
import type { IDogbletePoolRepository } from '@/src/domain/repositories/IDogbletePoolRepository';
import type { DogbletePool } from '@/src/domain/entities/DogbletePool';

const mockSetPool = vi.fn();
const mockUpdateDisplay = vi.fn();
const mockSetNextDogblete = vi.fn();
const mockSetLoading = vi.fn();
const mockSetError = vi.fn();
const mockGetActivePool = vi.fn();
const mockGetPoolDisplayAmount = vi.fn();
const mockSubscribeToPoolChanges = vi.fn().mockReturnValue(() => {});

const mockRepository: IDogbletePoolRepository = {
  getActivePool: mockGetActivePool,
  getPoolDisplayAmount: mockGetPoolDisplayAmount,
  subscribeToPoolChanges: mockSubscribeToPoolChanges,
};

vi.mock('@/lib/store/dogblete-pool-store', () => ({
  useDogbletePoolStore: vi.fn((selector: (state: Record<string, unknown>) => unknown) => {
    const state = {
      poolUsd: 0,
      poolVes: 0,
      displayUsd: 0,
      displayVes: 0,
      nextDogblete: null,
      lastResetAt: null,
      lastResetReason: null,
      isLoading: false,
      error: null,
      setPool: mockSetPool,
      updateDisplay: mockUpdateDisplay,
      setNextDogblete: mockSetNextDogblete,
      setLoading: mockSetLoading,
      setError: mockSetError,
      reset: vi.fn(),
    };
    return selector(state);
  }),
}));

vi.mock('@/lib/store/exchange-rate-store', () => ({
  useExchangeRateStore: vi.fn((selector: (state: Record<string, unknown>) => unknown) => {
    const state = {
      rate: 50,
      isLoading: false,
      error: null,
      fetchRate: vi.fn(),
    };
    return selector(state);
  }),
}));

describe('useDogbletePool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga piscina activa al montar', async () => {
    const pool: DogbletePool = {
      id: 'pool-1',
      poolUsd: 100,
      poolVes: 5000,
      status: 'active',
      lastResetAt: new Date(),
      createdAt: new Date(),
    };
    mockGetActivePool.mockResolvedValue(pool);
    mockGetPoolDisplayAmount.mockResolvedValue({ usd: 200, ves: 10000 });

    renderHook(() => useDogbletePool(6, 20, mockRepository));

    await waitFor(() => {
      expect(mockGetActivePool).toHaveBeenCalledTimes(1);
      expect(mockSetPool).toHaveBeenCalledWith(pool);
      expect(mockUpdateDisplay).toHaveBeenCalledWith(50);
    });
  });

  it('suscribe a cambios de la piscina', async () => {
    mockGetActivePool.mockResolvedValue(null);
    mockGetPoolDisplayAmount.mockResolvedValue({ usd: 0, ves: 0 });

    renderHook(() => useDogbletePool(6, 20, mockRepository));

    await waitFor(() => {
      expect(mockSubscribeToPoolChanges).toHaveBeenCalledTimes(1);
    });
  });

  it('calcula próximo Dogblete correctamente', async () => {
    mockGetActivePool.mockResolvedValue(null);
    mockGetPoolDisplayAmount.mockResolvedValue({ usd: 0, ves: 0 });

    renderHook(() => useDogbletePool(6, 20, mockRepository));

    await waitFor(() => {
      expect(mockSetNextDogblete).toHaveBeenCalled();
      const nextDate = mockSetNextDogblete.mock.calls[0]?.[0] as Date;
      expect(nextDate).toBeInstanceOf(Date);
      expect(nextDate.getDay()).toBe(6); // Sábado
      expect(nextDate.getHours()).toBe(20);
    });
  });

  it('maneja error al cargar piscina', async () => {
    mockGetActivePool.mockRejectedValue(new Error('Network error'));

    renderHook(() => useDogbletePool(6, 20, mockRepository));

    await waitFor(() => {
      expect(mockSetError).toHaveBeenCalledWith('Error al cargar la piscina del Dogblete');
    });
  });
});
