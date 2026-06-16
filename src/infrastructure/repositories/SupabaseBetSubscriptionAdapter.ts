import { supabase } from '@/src/infrastructure/config/supabase';
import type {
  IBetSubscriptionPort,
  BetChangeEvent,
} from '@/domain/repositories/IBetSubscriptionPort';

let subCounter = 0;

export class SupabaseBetSubscriptionAdapter implements IBetSubscriptionPort {
  subscribeToUserBets(
    userId: string,
    roundId: string,
    callback: (change: BetChangeEvent) => void,
  ): () => void {
    subCounter += 1;
    const channel = supabase
      .channel(`user_bets_${userId}_${roundId}_${subCounter}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bets', filter: `user_id=eq.${userId}` },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const change: BetChangeEvent = {
            event: payload.eventType as 'INSERT' | 'UPDATE',
            new: payload.new,
            old: payload.old,
          };
          callback(change);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}
