export interface PlaceBetInputDTO {
  userId: string;
  roundId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  currency?: 'USD' | 'VES';
}

export interface PlaceBetOutputDTO {
  success: boolean;
  betId?: string;
  newBalance?: number;
  potentialWin?: number;
  currency?: 'USD' | 'VES';
  message?: string;
  error?: string;
}

export interface MultipleBetItemDTO {
  animalNumber: string;
  animalName: string;
  betAmount: number;
}

export interface PlaceMultipleBetsInputDTO {
  userId: string;
  roundId: string;
  bets: MultipleBetItemDTO[];
  currency?: 'USD' | 'VES';
}

export interface PlaceMultipleBetsOutputDTO {
  success: boolean;
  betIds?: string[];
  newBalance?: number;
  totalBetAmount?: number;
  currency?: 'USD' | 'VES';
  message?: string;
  error?: string;
}
