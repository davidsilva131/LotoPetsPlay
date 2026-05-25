import type { Bet, PlaceBetRequest, PlaceBetResponse, GameSettings } from '../entities/Bet';

export interface IBetRepository {
  placeBet(request: PlaceBetRequest): Promise<PlaceBetResponse>;
  getUserBetsForRound(userId: string, roundId: string): Promise<Bet[]>;
  getGameSettings(): Promise<GameSettings>;
}
