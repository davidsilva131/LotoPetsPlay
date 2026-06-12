import { Currency } from '../value-objects/Currency';
import type { Bet } from '../entities/Bet';

interface BetEntityData {
  id: string;
  roundId: string;
  userId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  currency: 'USD' | 'VES';
  potentialWin: number;
  isWinner: boolean;
  payoutAmount: number;
  createdAt: Date;
  updatedAt?: Date;
}

interface PersistenceData {
  id: string;
  roundId: string;
  userId: string;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  potentialWin: number;
  isWinner: boolean;
  payoutAmount: number;
  currency?: 'USD' | 'VES';
  createdAt: Date;
  updatedAt?: Date;
}

export class BetEntity {
  private constructor(
    readonly id: string,
    readonly roundId: string,
    readonly userId: string,
    readonly animalNumber: string,
    readonly animalName: string,
    readonly betAmount: Currency,
    readonly potentialWin: Currency,
    readonly isWinner: boolean,
    readonly payoutAmount: Currency,
    readonly createdAt: Date,
    readonly updatedAt?: Date,
  ) {}

  static of(data: BetEntityData): BetEntity {
    if (data.betAmount <= 0) {
      throw new Error('Monto de apuesta debe ser mayor a 0');
    }

    if (!data.animalNumber) {
      throw new Error('Número de animal es requerido');
    }

    return new BetEntity(
      data.id,
      data.roundId,
      data.userId,
      data.animalNumber,
      data.animalName,
      Currency.of(data.betAmount, data.currency),
      Currency.of(data.potentialWin, data.currency),
      data.isWinner,
      Currency.of(data.payoutAmount, data.currency),
      data.createdAt,
      data.updatedAt,
    );
  }

  static fromPersistence(data: PersistenceData): BetEntity {
    return BetEntity.of({
      id: data.id,
      roundId: data.roundId,
      userId: data.userId,
      animalNumber: data.animalNumber,
      animalName: data.animalName,
      betAmount: data.betAmount,
      currency: data.currency ?? 'USD',
      potentialWin: data.potentialWin,
      isWinner: data.isWinner,
      payoutAmount: data.payoutAmount,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    });
  }

  canBeCancelled(): boolean {
    return !this.isWinner && this.payoutAmount.amount === 0;
  }

  toInterface(): Bet {
    return {
      id: this.id,
      roundId: this.roundId,
      userId: this.userId,
      animalNumber: this.animalNumber,
      animalName: this.animalName,
      betAmount: this.betAmount.amount,
      potentialWin: this.potentialWin.amount,
      isWinner: this.isWinner,
      payoutAmount: this.payoutAmount.amount,
      currency: this.betAmount.code,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
