import type { ExchangeRate } from '../entities/ExchangeRate';

export interface IExchangeRateRepository {
  getLatestRate(): Promise<number | null>;
  getRateHistory(limit?: number): Promise<ExchangeRate[]>;
  saveRate(rate: number, source?: string): Promise<void>;
}
