import type { PaginatedResultDTO } from './pagination.dto';

export interface BetHistoryItemDTO {
  id: string;
  roundId: string;
  roundNumber: number;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  potentialWin: number;
  isWinner: boolean;
  payoutAmount: number;
  currency?: 'USD' | 'VES';
  winningAnimal: string | null;
  roundStatus: string;
  createdAt: string;
}

export interface BetHistoryFiltersDTO {
  page: number;
  limit: number;
  animal?: string;
  isWinner?: boolean;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
}

export type BetHistoryResultDTO = PaginatedResultDTO<BetHistoryItemDTO>;
