export interface GameRoundRow {
  id: string;
  round_number: number;
  start_time: string;
  end_time: string | null;
  winning_number: string | null;
  winning_animal: string | null;
  total_bets_amount: number | null;
  total_payouts: number | null;
  house_profit: number | null;
  status: string;
  created_at: string;
  updated_at: string | null;
}
