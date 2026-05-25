import type { IUserStatsRepository } from '@/domain/repositories';
import type { UserStats } from '@/domain/entities';

export class GetUserStatsUseCase {
  constructor(private readonly userStatsRepository: IUserStatsRepository) {}

  async execute(): Promise<UserStats> {
    return await this.userStatsRepository.getUserStats();
  }
}
