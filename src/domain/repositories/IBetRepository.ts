import type {
  Bet,
  PlaceBetRequest,
  PlaceBetResponse,
  PlaceMultipleBetsRequest,
  PlaceMultipleBetsResponse,
  GameSettings,
} from '../entities/Bet';

export interface IBetRepository {
  placeBet(request: PlaceBetRequest): Promise<PlaceBetResponse>;
  placeMultipleBets(request: PlaceMultipleBetsRequest): Promise<PlaceMultipleBetsResponse>;
  getUserBetsForRound(userId: string, roundId: string): Promise<Bet[]>;
  getGameSettings(): Promise<GameSettings>;
}
