import { supabase } from '@/src/infrastructure/config/supabase';
import type { IBalanceQueryPort } from '@/domain/repositories/IBalanceQueryPort';

export class SupabaseBalanceQueryAdapter implements IBalanceQueryPort {
  async getBalance(userId: string): Promise<{ balance: number; balance_ves: number }> {
    const { data, error } = await supabase
      .from('profiles')
      .select('balance, balance_ves')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return { balance: 0, balance_ves: 0 };
    }
    return { balance: data.balance ?? 0, balance_ves: data.balance_ves ?? 0 };
  }
}
