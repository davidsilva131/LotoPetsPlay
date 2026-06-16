import { supabase } from '@/src/infrastructure/config/supabase';
import type { IGameRoundQueryPort } from '@/domain/repositories/IGameRoundQueryPort';
import type { GameRoundRow } from '@/domain/types/game-round-row';

export class SupabaseGameRoundQueryAdapter implements IGameRoundQueryPort {
  async getLatestRounds(limit: number): Promise<GameRoundRow[]> {
    const { data, error } = await supabase
      .from('game_rounds')
      .select('*')
      .order('round_number', { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data as GameRoundRow[];
  }

  async getRoundByNumber(roundNumber: number): Promise<GameRoundRow | null> {
    const { data, error } = await supabase
      .from('game_rounds')
      .select('*')
      .eq('round_number', roundNumber)
      .single();

    if (error || !data) return null;
    return data as GameRoundRow;
  }
}
