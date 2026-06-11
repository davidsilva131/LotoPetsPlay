import type { Bet } from '../entities/Bet';
import type { GameSettings } from '../entities/BetSettings';
import type { BetHistoryFilters, BetHistoryItem } from '../entities/BetHistory';
import type { PaginatedResponse } from '../entities/Pagination';
import type {
  PlaceBetRequest,
  PlaceBetResponse,
  PlaceMultipleBetsRequest,
  PlaceMultipleBetsResponse,
} from '../entities/BetRequests';

export interface IBetRepository {
  placeBet(request: PlaceBetRequest): Promise<PlaceBetResponse>;
  placeMultipleBets(request: PlaceMultipleBetsRequest): Promise<PlaceMultipleBetsResponse>;
  getUserBetsForRound(userId: string, roundId: string): Promise<Bet[]>;
  getGameSettings(): Promise<GameSettings>;
  getUserBetHistory(
    userId: string,
    filters: BetHistoryFilters,
  ): Promise<PaginatedResponse<BetHistoryItem>>;
}
