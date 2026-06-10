import type { IUserStatsRepository } from '@/domain/repositories';
import type { UserStats } from '@/domain/entities';

export class UserStatsRepository implements IUserStatsRepository {
  async getUserStats(): Promise<UserStats> {
    try {
      const response = await fetch('/api/stats', { cache: 'no-store' });
      if (!response.ok) {
        return { onlineUsers: 0, totalUsers: 0, lastUpdated: new Date() };
      }

      const { totalUsers } = await response.json();
      return {
        onlineUsers: 0,
        totalUsers: totalUsers ?? 0,
        lastUpdated: new Date(),
      };
    } catch {
      return { onlineUsers: 0, totalUsers: 0, lastUpdated: new Date() };
    }
  }
}
