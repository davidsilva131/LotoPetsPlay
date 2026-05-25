import type { Winner } from '../entities';

export interface IWinnerRepository {
  getLatestWinners(limit: number): Promise<Winner[]>;
}
