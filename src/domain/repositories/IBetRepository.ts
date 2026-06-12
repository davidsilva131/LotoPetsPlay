import type { Bet } from '../entities/Bet';
import type { GameSettings } from '../entities/BetSettings';
import type {
  BetHistoryFiltersDTO,
  BetHistoryItemDTO,
} from '@/application/dto/betting/bet-history.dto';
import type { PaginatedResultDTO } from '@/application/dto/betting/pagination.dto';
import type {
  PlaceBetInputDTO,
  PlaceBetOutputDTO,
  PlaceMultipleBetsInputDTO,
  PlaceMultipleBetsOutputDTO,
} from '@/application/dto/betting/bet-requests.dto';

export interface IBetRepository {
  placeBet(request: PlaceBetInputDTO): Promise<PlaceBetOutputDTO>;
  placeMultipleBets(request: PlaceMultipleBetsInputDTO): Promise<PlaceMultipleBetsOutputDTO>;
  getUserBetsForRound(userId: string, roundId: string): Promise<Bet[]>;
  getGameSettings(): Promise<GameSettings>;
  getUserBetHistory(
    userId: string,
    filters: BetHistoryFiltersDTO,
  ): Promise<PaginatedResultDTO<BetHistoryItemDTO>>;
}
