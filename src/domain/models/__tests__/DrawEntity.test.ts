import { describe, it, expect } from 'vitest';
import { DrawEntity } from '../DrawEntity';

function makeValidDraw(overrides?: Partial<Parameters<typeof DrawEntity.of>[0]>) {
  return DrawEntity.of({
    id: 'draw-1',
    roundNumber: 1,
    winningNumber: '',
    winningAnimal: '',
    status: 'open',
    minBetAmount: 1,
    maxBetAmount: 100,
    closesAt: new Date('2026-12-31'),
    createdAt: new Date('2026-06-12'),
    ...overrides,
  });
}

describe('DrawEntity', () => {
  describe('of (factory)', () => {
    it('crea entidad válida', () => {
      const draw = makeValidDraw();

      expect(draw.id).toBe('draw-1');
      expect(draw.roundNumber).toBe(1);
      expect(draw.status).toBe('open');
    });

    it('lanza error si roundNumber <= 0', () => {
      expect(() => makeValidDraw({ roundNumber: 0 })).toThrow();
      expect(() => makeValidDraw({ roundNumber: -1 })).toThrow();
    });

    it('lanza error si status inválido', () => {
      expect(() => makeValidDraw({ status: 'invalid' as never })).toThrow();
    });
  });

  describe('isClosed', () => {
    it('retorna true si status es completed', () => {
      const draw = makeValidDraw({ status: 'completed' });

      expect(draw.isClosed()).toBe(true);
    });

    it('retorna true si status es cancelled', () => {
      const draw = makeValidDraw({ status: 'cancelled' });

      expect(draw.isClosed()).toBe(true);
    });

    it('retorna false si status es open', () => {
      const draw = makeValidDraw({ status: 'open' });

      expect(draw.isClosed()).toBe(false);
    });

    it('retorna false si status es betting_closed', () => {
      const draw = makeValidDraw({ status: 'betting_closed' });

      expect(draw.isClosed()).toBe(false);
    });
  });

  describe('canAcceptBets', () => {
    it('retorna true si open y fecha futura', () => {
      const draw = makeValidDraw({
        status: 'open',
        closesAt: new Date('2099-12-31'),
      });

      expect(draw.canAcceptBets()).toBe(true);
    });

    it('retorna false si status no es open', () => {
      const draw = makeValidDraw({
        status: 'completed',
        closesAt: new Date('2099-12-31'),
      });

      expect(draw.canAcceptBets()).toBe(false);
    });

    it('retorna false si fecha pasada', () => {
      const draw = makeValidDraw({
        status: 'open',
        closesAt: new Date('2020-01-01'),
      });

      expect(draw.canAcceptBets()).toBe(false);
    });
  });

  describe('toInterface', () => {
    it('retorna shape compatible con GameRound', () => {
      const draw = makeValidDraw();
      const iface = draw.toInterface();

      expect(iface.id).toBe('draw-1');
      expect(iface.roundNumber).toBe(1);
    });
  });
});
