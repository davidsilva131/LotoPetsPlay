import type { IUserStatsRepository } from '@/domain/repositories';
import type { UserStats } from '@/domain/entities';

export class UserStatsRepository implements IUserStatsRepository {
  async getUserStats(): Promise<UserStats> {
    // TODO: Implementar llamada real a la API
    // Por ahora retornamos datos mock
    return {
      onlineUsers: 543,
      totalUsers: 12458,
      lastUpdated: new Date(),
    };
  }
}
