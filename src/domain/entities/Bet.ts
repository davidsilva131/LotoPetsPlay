export interface Bet {
  id: string;
  roundId: string;
  userId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  potentialWin: number;
  isWinner: boolean;
  payoutAmount: number;
  currency?: 'USD' | 'VES';
  createdAt: Date;
  updatedAt?: Date;
}

export interface PlaceBetRequest {
  userId: string;
  roundId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  currency?: 'USD' | 'VES';
}

export interface PlaceBetResponse {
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

export interface PlaceMultipleBetsRequest {
  userId: string;
  roundId: string;
  bets: MultipleBetItem[];
  currency?: 'USD' | 'VES';
}

export interface PlaceMultipleBetsResponse {
  success: boolean;
  betIds?: string[];
  newBalance?: number;
  totalBetAmount?: number;
  currency?: 'USD' | 'VES';
  message?: string;
  error?: string;
}

export interface GameSettings {
  minBetAmount: number;
  maxBetAmount: number;
  maxTotalBetPerRound: number;
  winMultiplier: number;
  dogbletteMultiplier: number;
  approximationMultiplier: number;
  dogNumber: number;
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

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
