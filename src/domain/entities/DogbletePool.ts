export interface DogbletePool {
  id: string;
  poolUsd: number;
  poolVes: number;
  status: 'active' | 'distributed' | 'reset';
  lastResetAt: Date;
  lastResetReason?: 'dogblete_win' | 'normal_perro_win' | 'manual';
  lastDogbleteRoundId?: string;
  createdAt: Date;
  updatedAt?: Date;
}
