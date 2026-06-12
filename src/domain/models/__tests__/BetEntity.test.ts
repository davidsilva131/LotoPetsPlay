import { describe, it, expect } from 'vitest';
import { BetEntity } from '../BetEntity';
import { Currency } from '../../value-objects/Currency';

function makeValidBet(overrides?: Partial<Parameters<typeof BetEntity.of>[0]>) {
  return BetEntity.of({
    id: 'bet-1',
    roundId: 'round-1',
    userId: 'user-1',
    animalNumber: '5',
    animalName: 'Perro',
    betAmount: 10,
    currency: 'USD',
    potentialWin: 50,
    isWinner: false,
    payoutAmount: 0,
    createdAt: new Date('2026-06-12'),
    ...overrides,
  });
}

describe('BetEntity', () => {
  describe('of (factory)', () => {
    it('crea entidad válida', () => {
      const bet = makeValidBet();

      expect(bet.id).toBe('bet-1');
      expect(bet.animalNumber).toBe('5');
      expect(bet.betAmount.amount).toBe(10);
    });

    it('lanza error si betAmount <= 0', () => {
      expect(() => makeValidBet({ betAmount: 0 })).toThrow();
      expect(() => makeValidBet({ betAmount: -5 })).toThrow();
    });

    it('lanza error si animalNumber vacío', () => {
      expect(() => makeValidBet({ animalNumber: '' })).toThrow();
    });
  });

  describe('canBeCancelled', () => {
    it('retorna true si no es ganador y no tiene payout', () => {
      const bet = makeValidBet({ isWinner: false, payoutAmount: 0 });

      expect(bet.canBeCancelled()).toBe(true);
    });

    it('retorna false si es ganador', () => {
      const bet = makeValidBet({ isWinner: true, payoutAmount: 50 });

      expect(bet.canBeCancelled()).toBe(false);
    });

    it('retorna false si tiene payout', () => {
      const bet = makeValidBet({ isWinner: false, payoutAmount: 10 });

      expect(bet.canBeCancelled()).toBe(false);
    });
  });

  describe('fromPersistence', () => {
    it('crea entidad desde datos de DB', () => {
      const bet = BetEntity.fromPersistence({
        id: 'bet-1',
        roundId: 'round-1',
        userId: 'user-1',
        animalNumber: '5',
        animalName: 'Perro',
        betAmount: 10,
        potentialWin: 50,
        isWinner: false,
        payoutAmount: 0,
        createdAt: new Date('2026-06-12'),
      });

      expect(bet.id).toBe('bet-1');
      expect(bet.betAmount.amount).toBe(10);
    });
  });

  describe('toInterface', () => {
    it('retorna shape compatible con interface Bet', () => {
      const bet = makeValidBet();
      const iface = bet.toInterface();

      expect(iface.id).toBe('bet-1');
      expect(iface.betAmount).toBe(10);
      expect(iface.animalNumber).toBe('5');
    });
  });
});
