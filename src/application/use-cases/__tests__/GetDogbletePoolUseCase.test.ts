import { describe, it, expect, vi } from 'vitest';
import { GetDogbletePoolUseCase } from '../GetDogbletePoolUseCase';
import type { IDogbletePoolRepository } from '@/src/domain/repositories/IDogbletePoolRepository';
import type { IExchangeRateRepository } from '@/src/domain/repositories/IExchangeRateRepository';

const mockPoolRepository: IDogbletePoolRepository = {
  getActivePool: vi.fn(),
  getPoolDisplayAmount: vi.fn(),
  subscribeToPoolChanges: vi.fn().mockReturnValue(() => {}),
};

const mockExchangeRateRepository: IExchangeRateRepository = {
  getLatestRate: vi.fn(),
  getRateHistory: vi.fn(),
  saveRate: vi.fn(),
};

describe('GetDogbletePoolUseCase', () => {
  it('retorna piscina y monto de display', async () => {
    const pool = {
      id: 'pool-1',
      poolUsd: 100,
      poolVes: 5000,
      status: 'active' as const,
      lastResetAt: new Date(),
      createdAt: new Date(),
    };

    vi.mocked(mockPoolRepository.getActivePool).mockResolvedValue(pool);
    vi.mocked(mockExchangeRateRepository.getLatestRate).mockResolvedValue(50);
    vi.mocked(mockPoolRepository.getPoolDisplayAmount).mockResolvedValue({ usd: 200, ves: 10000 });

    const useCase = new GetDogbletePoolUseCase(mockPoolRepository, mockExchangeRateRepository);
    const result = await useCase.execute();

    expect(result.pool).toEqual(pool);
    expect(result.displayAmount.usd).toBe(200);
    expect(result.displayAmount.ves).toBe(10000);
  });

  it('retorna display en cero si no hay piscina activa', async () => {
    vi.mocked(mockPoolRepository.getActivePool).mockResolvedValue(null);
    vi.mocked(mockExchangeRateRepository.getLatestRate).mockResolvedValue(50);

    const useCase = new GetDogbletePoolUseCase(mockPoolRepository, mockExchangeRateRepository);
    const result = await useCase.execute();

    expect(result.pool).toBeNull();
    expect(result.displayAmount.usd).toBe(0);
    expect(result.displayAmount.ves).toBe(0);
  });

  it('retorna display en cero si no hay rate', async () => {
    const pool = {
      id: 'pool-1',
      poolUsd: 100,
      poolVes: 5000,
      status: 'active' as const,
      lastResetAt: new Date(),
      createdAt: new Date(),
    };

    vi.mocked(mockPoolRepository.getActivePool).mockResolvedValue(pool);
    vi.mocked(mockExchangeRateRepository.getLatestRate).mockResolvedValue(null);

    const useCase = new GetDogbletePoolUseCase(mockPoolRepository, mockExchangeRateRepository);
    const result = await useCase.execute();

    expect(result.pool).toEqual(pool);
    expect(result.displayAmount.usd).toBe(0);
    expect(result.displayAmount.ves).toBe(0);
  });
});
