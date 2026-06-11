import { supabase } from '../config/supabase';
import type { ExchangeRate } from '@/src/domain/entities/ExchangeRate';
import type { IExchangeRateRepository } from '@/src/domain/repositories/IExchangeRateRepository';

export class ExchangeRateRepository implements IExchangeRateRepository {
  async getLatestRate(): Promise<number | null> {
    const { data, error } = await supabase
      .from('exchange_rates')
      .select('rate_usd_to_ves')
      .order('fetched_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) return null;
    return Number(data.rate_usd_to_ves);
  }

  async getRateHistory(limit = 30): Promise<ExchangeRate[]> {
    const { data, error } = await supabase
      .from('exchange_rates')
      .select('*')
      .order('fetched_at', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((row) => {
      const rate = row as {
        id: string;
        source: string;
        rate_usd_to_ves: number | string;
        fetched_at: string;
        created_at: string;
      };
      return {
        id: rate.id,
        source: rate.source,
        rateUsdToVes: Number(rate.rate_usd_to_ves),
        fetchedAt: new Date(rate.fetched_at),
        createdAt: new Date(rate.created_at),
      };
    });
  }

  async saveRate(rate: number, source = 'BCV'): Promise<void> {
    await supabase.from('exchange_rates').insert({
      source,
      rate_usd_to_ves: rate,
    });
  }
}
