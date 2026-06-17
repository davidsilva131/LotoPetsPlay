import type { DogbletePool } from '../entities/DogbletePool';
import { CurrencyPair } from '../value-objects/CurrencyPair';

type DogbletePoolStatus = 'active' | 'distributed' | 'reset';
type ResetReason = 'dogblete_win' | 'normal_perro_win' | 'manual';

interface DogbletePoolEntityData {
  id: string;
  poolUsd: number;
  poolVes: number;
  status: DogbletePoolStatus;
  lastResetAt: Date;
  lastResetReason?: ResetReason;
  lastDogbleteRoundId?: string;
  createdAt: Date;
  updatedAt?: Date;
}

interface PoolDisplayAmount {
  usd: number;
  ves: number;
}

export class DogbletePoolEntity {
  private constructor(
    readonly id: string,
    readonly poolUsd: number,
    readonly poolVes: number,
    readonly status: DogbletePoolStatus,
    readonly lastResetAt: Date,
    readonly lastResetReason: ResetReason | undefined,
    readonly lastDogbleteRoundId: string | undefined,
    readonly createdAt: Date,
    readonly updatedAt: Date | undefined,
  ) {}

  static of(data: DogbletePoolEntityData): DogbletePoolEntity {
    if (data.poolUsd < 0) {
      throw new Error('poolUsd no puede ser negativo');
    }

    if (data.poolVes < 0) {
      throw new Error('poolVes no puede ser negativo');
    }

    const validStatuses: DogbletePoolStatus[] = ['active', 'distributed', 'reset'];
    if (!validStatuses.includes(data.status)) {
      throw new Error(`Status inválido: ${data.status}`);
    }

    return new DogbletePoolEntity(
      data.id,
      data.poolUsd,
      data.poolVes,
      data.status,
      data.lastResetAt,
      data.lastResetReason,
      data.lastDogbleteRoundId,
      data.createdAt,
      data.updatedAt,
    );
  }

  addUsd(amount: number): DogbletePoolEntity {
    if (amount <= 0) {
      throw new Error('Monto USD debe ser mayor a 0');
    }

    return new DogbletePoolEntity(
      this.id,
      this.poolUsd + amount,
      this.poolVes,
      this.status,
      this.lastResetAt,
      this.lastResetReason,
      this.lastDogbleteRoundId,
      this.createdAt,
      this.updatedAt,
    );
  }

  addVes(amount: number): DogbletePoolEntity {
    if (amount <= 0) {
      throw new Error('Monto VES debe ser mayor a 0');
    }

    return new DogbletePoolEntity(
      this.id,
      this.poolUsd,
      this.poolVes + amount,
      this.status,
      this.lastResetAt,
      this.lastResetReason,
      this.lastDogbleteRoundId,
      this.createdAt,
      this.updatedAt,
    );
  }

  displayAmount(exchangeRate: number): PoolDisplayAmount {
    const pair = CurrencyPair.of(this.poolUsd, this.poolVes);

    return {
      usd: pair.toUsd(exchangeRate),
      ves: pair.toVes(exchangeRate),
    };
  }

  reset(reason: ResetReason, resetAt: Date): DogbletePoolEntity {
    const validReasons: ResetReason[] = ['dogblete_win', 'normal_perro_win', 'manual'];
    if (!validReasons.includes(reason)) {
      throw new Error(`Reason inválido: ${reason}`);
    }

    return new DogbletePoolEntity(
      this.id,
      0,
      0,
      'reset',
      resetAt,
      reason,
      this.lastDogbleteRoundId,
      this.createdAt,
      this.updatedAt,
    );
  }

  isActive(): boolean {
    return this.status === 'active';
  }

  toInterface(): DogbletePool {
    return {
      id: this.id,
      poolUsd: this.poolUsd,
      poolVes: this.poolVes,
      status: this.status,
      lastResetAt: this.lastResetAt,
      lastResetReason: this.lastResetReason,
      lastDogbleteRoundId: this.lastDogbleteRoundId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
