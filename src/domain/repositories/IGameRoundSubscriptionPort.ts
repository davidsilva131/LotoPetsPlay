import type { GameRoundRow } from '../types/game-round-row';

export type GameRoundChangeEvent = {
  event: 'INSERT' | 'UPDATE';
  new: GameRoundRow;
  old?: Partial<GameRoundRow>;
};

export interface IGameRoundSubscriptionPort {
  subscribeToChanges(callback: (change: GameRoundChangeEvent) => void): () => void;
}
