import type { DogbleteWinner } from '@/src/domain/entities/DogbleteWinner';
import type { IDogbleteWinnerRepository } from '@/src/domain/repositories/IDogbleteWinnerRepository';

export class GetDogbleteWinnersUseCase {
  constructor(private readonly winnerRepository: IDogbleteWinnerRepository) {}

  async execute(limit: number): Promise<DogbleteWinner[]> {
    return this.winnerRepository.getLatestWinners(limit);
  }
}
