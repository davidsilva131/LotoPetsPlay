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
