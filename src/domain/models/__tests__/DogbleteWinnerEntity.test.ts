import { describe, it, expect } from 'vitest';
import { DogbleteWinnerEntity } from '../DogbleteWinnerEntity';

function makeValidWinner(overrides?: Partial<Parameters<typeof DogbleteWinnerEntity.of>[0]>) {
  return DogbleteWinnerEntity.of({
    id: 'winner-1',
    poolId: 'pool-1',
    userId: 'user-1',
    roundId: 'round-1',
    betAmount: 10,
    currency: 'USD',
    normalPayout: 1000,
    poolShareAmount: 500,
    poolShareCurrency: 'USD',
    totalPayout: 1500,
    createdAt: new Date('2026-06-13'),
    ...overrides,
  });
}

describe('DogbleteWinnerEntity', () => {
  describe('of (factory)', () => {
    it('crea entidad válida', () => {
      const winner = makeValidWinner();

      expect(winner.id).toBe('winner-1');
      expect(winner.poolId).toBe('pool-1');
      expect(winner.totalPayout).toBe(1500);
      expect(winner.currency).toBe('USD');
    });

    it('lanza error si betAmount es menor o igual a cero', () => {
      expect(() => makeValidWinner({ betAmount: 0 })).toThrow();
      expect(() => makeValidWinner({ betAmount: -5 })).toThrow();
    });

    it('lanza error si totalPayout es negativo', () => {
      expect(() => makeValidWinner({ totalPayout: -1 })).toThrow();
    });

    it('lanza error si currency es inválida', () => {
      expect(() => makeValidWinner({ currency: 'EUR' as never })).toThrow();
    });

    it('lanza error si poolShareCurrency es inválida', () => {
      expect(() => makeValidWinner({ poolShareCurrency: 'EUR' as never })).toThrow();
    });
  });

  describe('toInterface', () => {
    it('retorna shape compatible con DogbleteWinner', () => {
      const winner = makeValidWinner();
      const iface = winner.toInterface();

      expect(iface.id).toBe('winner-1');
      expect(iface.betAmount).toBe(10);
      expect(iface.totalPayout).toBe(1500);
      expect(iface.currency).toBe('USD');
    });
  });
});
