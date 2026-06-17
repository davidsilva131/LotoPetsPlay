import type { DogbletePool } from '@/src/domain/entities/DogbletePool';
import type { IDogbletePoolRepository } from '@/src/domain/repositories/IDogbletePoolRepository';
import type { IExchangeRateRepository } from '@/src/domain/repositories/IExchangeRateRepository';

interface GetDogbletePoolResult {
  pool: DogbletePool | null;
  displayAmount: {
    usd: number;
    ves: number;
  };
}

export class GetDogbletePoolUseCase {
  constructor(
    private readonly poolRepository: IDogbletePoolRepository,
    private readonly exchangeRateRepository: IExchangeRateRepository,
  ) {}

  async execute(): Promise<GetDogbletePoolResult> {
    const [pool, rate] = await Promise.all([
      this.poolRepository.getActivePool(),
      this.exchangeRateRepository.getLatestRate(),
    ]);

    if (!pool || rate === null) {
      return {
        pool,
        displayAmount: { usd: 0, ves: 0 },
      };
    }

    const displayAmount = await this.poolRepository.getPoolDisplayAmount(rate);

    return {
      pool,
      displayAmount,
    };
  }
}
