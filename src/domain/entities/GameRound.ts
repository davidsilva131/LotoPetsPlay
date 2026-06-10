import type { Animal } from '@/lib/data/animals';

export interface GameRound {
  id: string;
  roundNumber: number;
  winningNumber: string;
  winningAnimal: string;
  animal: Animal;
  createdAt: Date;
}
