import type { GameRound } from '../entities/GameRound';

type DrawStatus = 'open' | 'betting_closed' | 'completed' | 'cancelled';

interface DrawEntityData {
  id: string;
  roundNumber: number;
  winningNumber: string;
  winningAnimal: string;
  status: DrawStatus;
  minBetAmount: number;
  maxBetAmount: number;
  closesAt: Date;
  createdAt: Date;
}

export class DrawEntity {
  private constructor(
    readonly id: string,
    readonly roundNumber: number,
    readonly winningNumber: string,
    readonly winningAnimal: string,
    readonly status: DrawStatus,
    readonly minBetAmount: number,
    readonly maxBetAmount: number,
    readonly closesAt: Date,
    readonly createdAt: Date,
  ) {}

  static of(data: DrawEntityData): DrawEntity {
    if (data.roundNumber <= 0) {
      throw new Error('roundNumber debe ser mayor a 0');
    }

    const validStatuses: DrawStatus[] = ['open', 'betting_closed', 'completed', 'cancelled'];
    if (!validStatuses.includes(data.status)) {
      throw new Error(`Status inválido: ${data.status}`);
    }

    return new DrawEntity(
      data.id,
      data.roundNumber,
      data.winningNumber,
      data.winningAnimal,
      data.status,
      data.minBetAmount,
      data.maxBetAmount,
      data.closesAt,
      data.createdAt,
    );
  }

  isClosed(): boolean {
    return this.status === 'completed' || this.status === 'cancelled';
  }

  canAcceptBets(): boolean {
    return this.status === 'open' && this.closesAt > new Date();
  }

  toInterface(): GameRound {
    return {
      id: this.id,
      roundNumber: this.roundNumber,
      winningNumber: this.winningNumber,
      winningAnimal: this.winningAnimal,
      animal: { number: '0', name: '', icon: '', image: '' },
      createdAt: this.createdAt,
    };
  }
}
