import { supabase } from '../config/supabase';
import type { DogbleteWinner } from '@/src/domain/entities/DogbleteWinner';
import type { IDogbleteWinnerRepository } from '@/src/domain/repositories/IDogbleteWinnerRepository';

interface DogbleteWinnerRow {
  id: string;
  pool_id: string;
  user_id: string;
  round_id: string;
  bet_amount: number;
  currency: 'USD' | 'VES';
  normal_payout: number;
  pool_share_amount: number;
  pool_share_currency: 'USD' | 'VES';
  total_payout: number;
  created_at: string;
}

function mapRowToEntity(row: DogbleteWinnerRow): DogbleteWinner {
  return {
    id: row.id,
    poolId: row.pool_id,
    userId: row.user_id,
    roundId: row.round_id,
    betAmount: Number(row.bet_amount),
    currency: row.currency,
    normalPayout: Number(row.normal_payout),
    poolShareAmount: Number(row.pool_share_amount),
    poolShareCurrency: row.pool_share_currency,
    totalPayout: Number(row.total_payout),
    createdAt: new Date(row.created_at),
  };
}

export class DogbleteWinnerRepository implements IDogbleteWinnerRepository {
  async getLatestWinners(limit: number): Promise<DogbleteWinner[]> {
    try {
      const { data, error } = await supabase
        .from('dogblete_winners')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error || !data) {
        return [];
      }

      return (data as DogbleteWinnerRow[]).map(mapRowToEntity);
    } catch {
      return [];
    }
  }
}
