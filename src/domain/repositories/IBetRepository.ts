import type { Bet } from '../entities/Bet';
import type { GameSettings } from '../entities/BetSettings';
import type {
  PlaceBetInput,
  PlaceBetOutput,
  PlaceMultipleBetsInput,
  PlaceMultipleBetsOutput,
  BetHistoryFilters,
  BetHistoryItem,
  PaginatedResult,
} from '../types/betting';

export interface IBetRepository {
  placeBet(request: PlaceBetInput): Promise<PlaceBetOutput>;
  placeMultipleBets(request: PlaceMultipleBetsInput): Promise<PlaceMultipleBetsOutput>;
  getUserBetsForRound(userId: string, roundId: string): Promise<Bet[]>;
  getGameSettings(): Promise<GameSettings>;
  getUserBetHistory(
    userId: string,
    filters: BetHistoryFilters,
  ): Promise<PaginatedResult<BetHistoryItem>>;
}
