import type { GameRound } from '../entities';

export interface IGameRoundRepository {
  getLatestWinners(limit: number): Promise<GameRound[]>;
}
