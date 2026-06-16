import type { IUserStatsRepository } from '@/domain/repositories';
import type { UserStats } from '@/domain/entities';
import { supabase } from '../config/supabase';

export class UserStatsRepository implements IUserStatsRepository {
  async getUserStats(): Promise<UserStats> {
    try {
      const { data, error } = await supabase.from('profiles').select('id');

      if (error) {
        return { onlineUsers: 0, totalUsers: 0, lastUpdated: new Date() };
      }

      return {
        onlineUsers: 0,
        totalUsers: data?.length ?? 0,
        lastUpdated: new Date(),
      };
    } catch {
      return { onlineUsers: 0, totalUsers: 0, lastUpdated: new Date() };
    }
  }
}
