import { supabase } from '@/src/infrastructure/config/supabase';
import type { IRoundFinisherPort } from '@/domain/repositories/IRoundFinisherPort';

export class SupabaseRoundFinisherAdapter implements IRoundFinisherPort {
  async checkAndFinishRound(): Promise<void> {
    await supabase.rpc('check_and_finish_round');
  }
}
