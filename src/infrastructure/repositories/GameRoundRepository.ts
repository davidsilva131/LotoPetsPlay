import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS } from '@/lib/data/animals';
import type { IGameRoundRepository } from '@/domain/repositories';
import type { GameRound } from '@/domain/entities';

export class GameRoundRepository implements IGameRoundRepository {
  async getLatestWinners(limit: number): Promise<GameRound[]> {
    const { data, error } = await supabase
      .from('game_rounds')
      .select('id, round_number, winning_number, winning_animal, created_at')
      .not('winning_number', 'is', null)
      .order('round_number', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data
      .map((row) => {
        const animal = ANIMALS.find((a) => a.number === row.winning_number);
        if (!animal) return null;

        return {
          id: row.id,
          roundNumber: row.round_number,
          winningNumber: row.winning_number,
          winningAnimal: row.winning_animal || animal.name,
          animal,
          createdAt: new Date(row.created_at),
        };
      })
      .filter((r): r is GameRound => r !== null);
  }
}
