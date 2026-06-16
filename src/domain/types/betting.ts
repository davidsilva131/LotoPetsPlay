export interface PlaceBetInput {
  userId: string;
  roundId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  currency?: 'USD' | 'VES';
}

export interface PlaceBetOutput {
  success: boolean;
  betId?: string;
  newBalance?: number;
  potentialWin?: number;
  currency?: 'USD' | 'VES';
  message?: string;
  error?: string;
}

export interface MultipleBetItem {
  animalNumber: string;
  animalName: string;
  betAmount: number;
}

export interface PlaceMultipleBetsInput {
  userId: string;
  roundId: string;
  bets: MultipleBetItem[];
  currency?: 'USD' | 'VES';
}

export interface PlaceMultipleBetsOutput {
  success: boolean;
  betIds?: string[];
  newBalance?: number;
  totalBetAmount?: number;
  currency?: 'USD' | 'VES';
  message?: string;
  error?: string;
}

export interface BetHistoryItem {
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

export interface BetHistoryFilters {
  page: number;
  limit: number;
  animal?: string;
  isWinner?: boolean;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
