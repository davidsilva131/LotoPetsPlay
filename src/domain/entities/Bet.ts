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
  createdAt: Date;
  updatedAt?: Date;
}

export interface PlaceBetRequest {
  userId: string;
  roundId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
}

export interface PlaceBetResponse {
  success: boolean;
  betId?: string;
  newBalance?: number;
  potentialWin?: number;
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
