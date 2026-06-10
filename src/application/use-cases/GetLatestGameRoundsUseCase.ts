import type { IGameRoundRepository } from '@/domain/repositories';
import type { GameRound } from '@/domain/entities';

export class GetLatestGameRoundsUseCase {
  constructor(private readonly gameRoundRepository: IGameRoundRepository) {}

  async execute(limit: number = 4): Promise<GameRound[]> {
    return await this.gameRoundRepository.getLatestWinners(limit);
  }
}
