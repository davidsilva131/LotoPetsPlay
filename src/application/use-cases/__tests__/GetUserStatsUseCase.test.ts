import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetUserStatsUseCase } from '../GetUserStatsUseCase';
import { createMockUserStatsRepository } from '@/lib/test/mock-repositories';
import { makeUserStats } from '@/lib/test/factories';
import type { IUserStatsRepository } from '@/domain/repositories/IUserStatsRepository';

describe('GetUserStatsUseCase', () => {
  let userStatsRepo: IUserStatsRepository;
  let useCase: GetUserStatsUseCase;

  beforeEach(() => {
    userStatsRepo = createMockUserStatsRepository();
    useCase = new GetUserStatsUseCase(userStatsRepo);
  });

  it('retorna stats del repo', async () => {
    const stats = makeUserStats();
    vi.mocked(userStatsRepo.getUserStats).mockResolvedValue(stats);

    const result = await useCase.execute();

    expect(result).toEqual(stats);
    expect(userStatsRepo.getUserStats).toHaveBeenCalled();
  });

  it('error del repo → propaga el error', async () => {
    vi.mocked(userStatsRepo.getUserStats).mockRejectedValue(new Error('Service unavailable'));

    await expect(useCase.execute()).rejects.toThrow('Service unavailable');
  });
});
