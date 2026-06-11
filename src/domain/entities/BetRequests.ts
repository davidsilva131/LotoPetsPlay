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
