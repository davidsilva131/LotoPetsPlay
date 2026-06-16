import { supabase } from '@/src/infrastructure/config/supabase';
import type {
  IBalanceSubscriptionPort,
  BalanceChangeCallback,
  WinNotificationCallback,
} from '@/domain/repositories/IBalanceSubscriptionPort';

let subCounter = 0;

export class SupabaseBalanceSubscriptionAdapter implements IBalanceSubscriptionPort {
  subscribeToBalanceChanges(userId: string, callback: BalanceChangeCallback): () => void {
    subCounter += 1;
    const channel = supabase
      .channel(`profile_balance_${userId}_${subCounter}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const newData = payload.new as { balance: number; balance_ves: number };
          callback({ balance: newData.balance, balance_ves: newData.balance_ves });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  subscribeToWinNotifications(userId: string, callback: WinNotificationCallback): () => void {
    subCounter += 1;
    const channel = supabase
      .channel(`winners_${userId}_${subCounter}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'winners', filter: `user_id=eq.${userId}` },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          callback({
            animal_name: payload.new.animal_name,
            bet_amount: payload.new.bet_amount,
            win_amount: payload.new.win_amount,
            multiplier: payload.new.multiplier,
            currency: payload.new.currency,
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}
