import { describe, it, expect, vi } from 'vitest';
import { GetDogbleteWinnersUseCase } from '../GetDogbleteWinnersUseCase';
import type { IDogbleteWinnerRepository } from '@/src/domain/repositories/IDogbleteWinnerRepository';

const mockRepository: IDogbleteWinnerRepository = {
  getLatestWinners: vi.fn(),
};

describe('GetDogbleteWinnersUseCase', () => {
  it('retorna ganadores del repositorio', async () => {
    const winners = [
      {
        id: 'winner-1',
        poolId: 'pool-1',
        userId: 'user-1',
        roundId: 'round-1',
        betAmount: 10,
        currency: 'USD' as const,
        normalPayout: 1000,
        poolShareAmount: 500,
        poolShareCurrency: 'USD' as const,
        totalPayout: 1500,
        createdAt: new Date(),
      },
    ];

    vi.mocked(mockRepository.getLatestWinners).mockResolvedValue(winners);

    const useCase = new GetDogbleteWinnersUseCase(mockRepository);
    const result = await useCase.execute(10);

    expect(result).toEqual(winners);
    expect(mockRepository.getLatestWinners).toHaveBeenCalledWith(10);
  });
});
