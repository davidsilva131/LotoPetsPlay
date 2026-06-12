import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetLatestGameRoundsUseCase } from '../GetLatestGameRoundsUseCase';
import { createMockGameRoundRepository } from '@/lib/test/mock-repositories';
import { makeGameRound } from '@/lib/test/factories';
import type { IGameRoundRepository } from '@/domain/repositories/IGameRoundRepository';

describe('GetLatestGameRoundsUseCase', () => {
  let gameRoundRepo: IGameRoundRepository;
  let useCase: GetLatestGameRoundsUseCase;

  beforeEach(() => {
    gameRoundRepo = createMockGameRoundRepository();
    useCase = new GetLatestGameRoundsUseCase(gameRoundRepo);
  });

  it('retorna game rounds del repo', async () => {
    const rounds = [makeGameRound(), makeGameRound({ id: 'round-2', roundNumber: 2 })];
    vi.mocked(gameRoundRepo.getLatestWinners).mockResolvedValue(rounds);

    const result = await useCase.execute();

    expect(result).toEqual(rounds);
    expect(gameRoundRepo.getLatestWinners).toHaveBeenCalledWith(4);
  });

  it('usa default limit de 4', async () => {
    vi.mocked(gameRoundRepo.getLatestWinners).mockResolvedValue([]);

    await useCase.execute();

    expect(gameRoundRepo.getLatestWinners).toHaveBeenCalledWith(4);
  });

  it('respeta limit personalizado', async () => {
    vi.mocked(gameRoundRepo.getLatestWinners).mockResolvedValue([]);

    await useCase.execute(10);

    expect(gameRoundRepo.getLatestWinners).toHaveBeenCalledWith(10);
  });

  it('error del repo → propaga el error', async () => {
    vi.mocked(gameRoundRepo.getLatestWinners).mockRejectedValue(new Error('DB error'));

    await expect(useCase.execute()).rejects.toThrow('DB error');
  });
});
