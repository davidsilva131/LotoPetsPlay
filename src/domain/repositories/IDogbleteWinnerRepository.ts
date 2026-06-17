import type { DogbleteWinner } from '../entities/DogbleteWinner';

export interface IDogbleteWinnerRepository {
  getLatestWinners(limit: number): Promise<DogbleteWinner[]>;
}
