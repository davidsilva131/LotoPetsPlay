import { supabase } from '@/src/infrastructure/config/supabase';
import type { IAuthSessionQueryPort } from '@/domain/repositories/IAuthSessionQueryPort';

export class SupabaseAuthSessionQueryAdapter implements IAuthSessionQueryPort {
  async getAccessToken(): Promise<string | null> {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }
}
