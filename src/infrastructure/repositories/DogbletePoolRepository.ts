import { supabase } from '../config/supabase';
import { CurrencyPair } from '@/src/domain/value-objects/CurrencyPair';
import type { DogbletePool } from '@/src/domain/entities/DogbletePool';
import type {
  IDogbletePoolRepository,
  PoolDisplayAmount,
} from '@/src/domain/repositories/IDogbletePoolRepository';

interface DogbletePoolRow {
  id: string;
  pool_usd: number;
  pool_ves: number;
  status: 'active' | 'distributed' | 'reset';
  last_reset_at: string;
  last_reset_reason?: 'dogblete_win' | 'normal_perro_win' | 'manual';
  last_dogblete_round_id?: string;
  created_at: string;
  updated_at?: string;
}

let subCounter = 0;

function mapRowToEntity(row: DogbletePoolRow): DogbletePool {
  return {
    id: row.id,
    poolUsd: Number(row.pool_usd),
    poolVes: Number(row.pool_ves),
    status: row.status,
    lastResetAt: new Date(row.last_reset_at),
    lastResetReason: row.last_reset_reason,
    lastDogbleteRoundId: row.last_dogblete_round_id,
    createdAt: new Date(row.created_at),
    updatedAt: row.updated_at ? new Date(row.updated_at) : undefined,
  };
}

export class DogbletePoolRepository implements IDogbletePoolRepository {
  async getActivePool(): Promise<DogbletePool | null> {
    try {
      const { data, error } = await supabase
        .from('dogblete_pools')
        .select('*')
        .eq('status', 'active')
        .limit(1)
        .single();

      if (error || !data) {
        return null;
      }

      return mapRowToEntity(data as DogbletePoolRow);
    } catch {
      return null;
    }
  }

  async getPoolDisplayAmount(exchangeRate: number): Promise<PoolDisplayAmount> {
    const pool = await this.getActivePool();

    if (!pool) {
      return { usd: 0, ves: 0 };
    }

    const pair = CurrencyPair.of(pool.poolUsd, pool.poolVes);

    return {
      usd: pair.toUsd(exchangeRate),
      ves: pair.toVes(exchangeRate),
    };
  }

  subscribeToPoolChanges(callback: (pool: DogbletePool) => void): () => void {
    subCounter += 1;
    const channelName = `dogblete_pools_changes_${subCounter}_${Date.now()}`;

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dogblete_pools' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const row = payload.new as DogbletePoolRow;
          if (row) {
            callback(mapRowToEntity(row));
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}
