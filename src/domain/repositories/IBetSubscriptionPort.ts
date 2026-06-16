export type BetChangeEvent = {
  event: 'INSERT' | 'UPDATE';
  new: {
    id: string;
    round_id: string;
    animal_number: string;
    animal_name: string;
    bet_amount: number;
    potential_win: number;
    is_winner: boolean;
    payout_amount: number;
    currency?: string;
    created_at: string;
  };
  old?: {
    is_winner?: boolean;
  };
};

export interface IBetSubscriptionPort {
  subscribeToUserBets(
    userId: string,
    roundId: string,
    callback: (change: BetChangeEvent) => void,
  ): () => void;
}
