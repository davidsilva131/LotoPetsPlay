export interface DogbleteWinner {
  id: string;
  poolId: string;
  userId: string;
  roundId: string;
  betAmount: number;
  currency: 'USD' | 'VES';
  normalPayout: number;
  poolShareAmount: number;
  poolShareCurrency: 'USD' | 'VES';
  totalPayout: number;
  createdAt: Date;
}
