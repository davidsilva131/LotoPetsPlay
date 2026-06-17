import type { DogbleteWinner } from '../entities/DogbleteWinner';

type WinnerCurrency = 'USD' | 'VES';

interface DogbleteWinnerEntityData {
  id: string;
  poolId: string;
  userId: string;
  roundId: string;
  betAmount: number;
  currency: WinnerCurrency;
  normalPayout: number;
  poolShareAmount: number;
  poolShareCurrency: WinnerCurrency;
  totalPayout: number;
  createdAt: Date;
}

export class DogbleteWinnerEntity {
  private constructor(
    readonly id: string,
    readonly poolId: string,
    readonly userId: string,
    readonly roundId: string,
    readonly betAmount: number,
    readonly currency: WinnerCurrency,
    readonly normalPayout: number,
    readonly poolShareAmount: number,
    readonly poolShareCurrency: WinnerCurrency,
    readonly totalPayout: number,
    readonly createdAt: Date,
  ) {}

  static of(data: DogbleteWinnerEntityData): DogbleteWinnerEntity {
    if (data.betAmount <= 0) {
      throw new Error('betAmount debe ser mayor a 0');
    }

    if (data.totalPayout < 0) {
      throw new Error('totalPayout no puede ser negativo');
    }

    const validCurrencies: WinnerCurrency[] = ['USD', 'VES'];
    if (!validCurrencies.includes(data.currency)) {
      throw new Error(`Currency inválida: ${data.currency}`);
    }

    if (!validCurrencies.includes(data.poolShareCurrency)) {
      throw new Error(`poolShareCurrency inválida: ${data.poolShareCurrency}`);
    }

    return new DogbleteWinnerEntity(
      data.id,
      data.poolId,
      data.userId,
      data.roundId,
      data.betAmount,
      data.currency,
      data.normalPayout,
      data.poolShareAmount,
      data.poolShareCurrency,
      data.totalPayout,
      data.createdAt,
    );
  }

  toInterface(): DogbleteWinner {
    return {
      id: this.id,
      poolId: this.poolId,
      userId: this.userId,
      roundId: this.roundId,
      betAmount: this.betAmount,
      currency: this.currency,
      normalPayout: this.normalPayout,
      poolShareAmount: this.poolShareAmount,
      poolShareCurrency: this.poolShareCurrency,
      totalPayout: this.totalPayout,
      createdAt: this.createdAt,
    };
  }
}
