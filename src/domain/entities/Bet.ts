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
