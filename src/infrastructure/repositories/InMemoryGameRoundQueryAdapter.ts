import type { IGameRoundQueryPort } from '@/domain/repositories/IGameRoundQueryPort';
import type { GameRoundRow } from '@/domain/types/game-round-row';

export class InMemoryGameRoundQueryAdapter implements IGameRoundQueryPort {
  private rounds: GameRoundRow[] = [
    {
      id: 'round-1',
      round_number: 1,
      start_time: new Date(Date.now() - 600000).toISOString(),
      end_time: new Date(Date.now() - 300000).toISOString(),
      winning_number: '01',
      winning_animal: 'Leon',
      total_bets_amount: 500,
      total_payouts: 250,
      house_profit: 250,
      status: 'completed',
      created_at: new Date(Date.now() - 600000).toISOString(),
      updated_at: null,
    },
    {
      id: 'round-2',
      round_number: 2,
      start_time: new Date(Date.now() - 300000).toISOString(),
      end_time: new Date(Date.now() + 120000).toISOString(),
      winning_number: null,
      winning_animal: null,
      total_bets_amount: null,
      total_payouts: null,
      house_profit: null,
      status: 'betting',
      created_at: new Date(Date.now() - 300000).toISOString(),
      updated_at: null,
    },
  ];

  async getLatestRounds(limit: number): Promise<GameRoundRow[]> {
    return this.rounds.slice(0, limit);
  }

  async getRoundByNumber(roundNumber: number): Promise<GameRoundRow | null> {
    return this.rounds.find((r) => r.round_number === roundNumber) ?? null;
  }
}
