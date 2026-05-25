import type { IWinnerRepository } from '@/domain/repositories';
import type { Winner } from '@/domain/entities';

export class WinnerRepository implements IWinnerRepository {
  async getLatestWinners(limit: number): Promise<Winner[]> {
    // TODO: Implementar llamada real a la API
    // Por ahora retornamos datos mock
    const mockWinners: Winner[] = [
      {
        id: '1',
        username: 'Ganador 1',
        amount: 1000,
        animal: 'Perro',
        timestamp: new Date(),
      },
      {
        id: '2',
        username: 'Ganador 2',
        amount: 500,
        animal: 'Gato',
        timestamp: new Date(),
      },
      {
        id: '3',
        username: 'Ganador 3',
        amount: 750,
        animal: 'Conejo',
        timestamp: new Date(),
      },
      {
        id: '4',
        username: 'Ganador 4',
        amount: 2000,
        animal: 'León',
        timestamp: new Date(),
      },
    ];

    return mockWinners.slice(0, limit);
  }
}
