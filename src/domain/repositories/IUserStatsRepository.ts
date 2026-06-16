import type { UserStats } from '../entities/UserStats';

export interface IUserStatsRepository {
  getUserStats(): Promise<UserStats>;
}
