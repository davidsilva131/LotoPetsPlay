import type { DogbletePool } from '../entities/DogbletePool';

export interface PoolDisplayAmount {
  usd: number;
  ves: number;
}

export interface IDogbletePoolRepository {
  getActivePool(): Promise<DogbletePool | null>;
  getPoolDisplayAmount(exchangeRate: number): Promise<PoolDisplayAmount>;
  subscribeToPoolChanges(callback: (pool: DogbletePool) => void): () => void;
}
