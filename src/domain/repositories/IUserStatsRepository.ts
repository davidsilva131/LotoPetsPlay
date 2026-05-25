import type { UserStats } from '../entities';

export interface IUserStatsRepository {
  getUserStats(): Promise<UserStats>;
}
