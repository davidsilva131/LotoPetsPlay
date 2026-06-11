export interface ExchangeRate {
  id: string;
  source: string;
  rateUsdToVes: number;
  fetchedAt: Date;
  createdAt: Date;
}
