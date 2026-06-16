import type { GameRoundRow } from '../types/game-round-row';

export interface IGameRoundQueryPort {
  getLatestRounds(limit: number): Promise<GameRoundRow[]>;
  getRoundByNumber(roundNumber: number): Promise<GameRoundRow | null>;
}
