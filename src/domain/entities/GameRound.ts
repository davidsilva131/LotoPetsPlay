import type { Animal } from '@/domain/entities/Animal';

export interface GameRound {
  id: string;
  roundNumber: number;
  winningNumber: string;
  winningAnimal: string;
  animal: Animal;
  createdAt: Date;
}
