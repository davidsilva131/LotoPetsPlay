import type { IWinnerRepository } from '@/domain/repositories';
import type { Winner } from '@/domain/entities';

export class GetLatestWinnersUseCase {
  constructor(private readonly winnerRepository: IWinnerRepository) {}

  async execute(limit: number = 4): Promise<Winner[]> {
    return await this.winnerRepository.getLatestWinners(limit);
  }
}
