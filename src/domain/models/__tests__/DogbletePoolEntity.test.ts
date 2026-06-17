import { describe, it, expect } from 'vitest';
import { DogbletePoolEntity } from '../DogbletePoolEntity';

function makeValidPool(overrides?: Partial<Parameters<typeof DogbletePoolEntity.of>[0]>) {
  return DogbletePoolEntity.of({
    id: 'pool-1',
    poolUsd: 100,
    poolVes: 5000,
    status: 'active',
    lastResetAt: new Date('2026-06-12'),
    createdAt: new Date('2026-06-12'),
    ...overrides,
  });
}

describe('DogbletePoolEntity', () => {
  describe('of (factory)', () => {
    it('crea entidad válida', () => {
      const pool = makeValidPool();

      expect(pool.id).toBe('pool-1');
      expect(pool.poolUsd).toBe(100);
      expect(pool.poolVes).toBe(5000);
      expect(pool.status).toBe('active');
    });

    it('lanza error si poolUsd es negativo', () => {
      expect(() => makeValidPool({ poolUsd: -1 })).toThrow();
    });

    it('lanza error si poolVes es negativo', () => {
      expect(() => makeValidPool({ poolVes: -1 })).toThrow();
    });

    it('lanza error si status es inválido', () => {
      expect(() => makeValidPool({ status: 'invalid' as never })).toThrow();
    });
  });

  describe('addUsd', () => {
    it('incrementa poolUsd', () => {
      const pool = makeValidPool();
      const updated = pool.addUsd(50);

      expect(updated.poolUsd).toBe(150);
      expect(updated.poolVes).toBe(5000);
    });

    it('lanza error si monto es negativo', () => {
      const pool = makeValidPool();

      expect(() => pool.addUsd(-10)).toThrow();
    });

    it('lanza error si monto es cero', () => {
      const pool = makeValidPool();

      expect(() => pool.addUsd(0)).toThrow();
    });
  });

  describe('addVes', () => {
    it('incrementa poolVes', () => {
      const pool = makeValidPool();
      const updated = pool.addVes(2500);

      expect(updated.poolVes).toBe(7500);
      expect(updated.poolUsd).toBe(100);
    });

    it('lanza error si monto es negativo o cero', () => {
      const pool = makeValidPool();

      expect(() => pool.addVes(-10)).toThrow();
      expect(() => pool.addVes(0)).toThrow();
    });
  });

  describe('displayAmount', () => {
    it('calcula USD equivalente usando el rate', () => {
      const pool = makeValidPool({ poolUsd: 100, poolVes: 5000 });
      const display = pool.displayAmount(50); // 1 USD = 50 VES

      expect(display.usd).toBe(200); // 100 + (5000 / 50)
      expect(display.ves).toBe(10000); // 100 * 50
    });

    it('lanza error si rate es menor o igual a cero', () => {
      const pool = makeValidPool();

      expect(() => pool.displayAmount(0)).toThrow();
      expect(() => pool.displayAmount(-5)).toThrow();
    });
  });

  describe('reset', () => {
    it('resetea montos a cero y cambia estado', () => {
      const pool = makeValidPool({ poolUsd: 100, poolVes: 5000 });
      const resetAt = new Date('2026-06-13');
      const updated = pool.reset('normal_perro_win', resetAt);

      expect(updated.poolUsd).toBe(0);
      expect(updated.poolVes).toBe(0);
      expect(updated.status).toBe('reset');
      expect(updated.lastResetReason).toBe('normal_perro_win');
      expect(updated.lastResetAt).toBe(resetAt);
    });

    it('lanza error si reason es inválido', () => {
      const pool = makeValidPool();

      expect(() => pool.reset('invalid' as never, new Date())).toThrow();
    });
  });

  describe('isActive', () => {
    it('retorna true cuando status es active', () => {
      const pool = makeValidPool({ status: 'active' });

      expect(pool.isActive()).toBe(true);
    });

    it('retorna false cuando status no es active', () => {
      const pool = makeValidPool({ status: 'distributed' });

      expect(pool.isActive()).toBe(false);
    });
  });

  describe('toInterface', () => {
    it('retorna shape compatible con DogbletePool', () => {
      const pool = makeValidPool();
      const iface = pool.toInterface();

      expect(iface.id).toBe('pool-1');
      expect(iface.poolUsd).toBe(100);
      expect(iface.poolVes).toBe(5000);
      expect(iface.status).toBe('active');
    });
  });
});
