import { supabase } from '@/src/infrastructure/config/supabase';
import type {
  IGameRoundSubscriptionPort,
  GameRoundChangeEvent,
} from '@/domain/repositories/IGameRoundSubscriptionPort';

let subCounter = 0;

export class SupabaseGameRoundSubscriptionAdapter implements IGameRoundSubscriptionPort {
  subscribeToChanges(callback: (change: GameRoundChangeEvent) => void): () => void {
    subCounter += 1;
    const channelName = `game_rounds_changes_${subCounter}_${Date.now()}`;

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_rounds' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const event = payload.eventType as 'INSERT' | 'UPDATE';
          const change: GameRoundChangeEvent = {
            event,
            new: payload.new as GameRoundChangeEvent['new'],
            old: payload.old as GameRoundChangeEvent['old'],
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
