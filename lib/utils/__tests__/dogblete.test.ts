import { describe, it, expect } from 'vitest';
import { isDogbleteRound } from '../dogblete';

describe('isDogbleteRound', () => {
  it('retorna true cuando dia y hora coinciden', () => {
    const startTime = new Date('2026-06-13T20:00:00').toISOString(); // Sábado 8pm local
    expect(isDogbleteRound(startTime, 6, 20)).toBe(true);
  });

  it('retorna false cuando el dia no coincide', () => {
    const startTime = new Date('2026-06-12T20:00:00').toISOString(); // Viernes 8pm
    expect(isDogbleteRound(startTime, 6, 20)).toBe(false);
  });

  it('retorna false cuando la hora no coincide', () => {
    const startTime = new Date('2026-06-13T19:00:00').toISOString(); // Sábado 7pm
    expect(isDogbleteRound(startTime, 6, 20)).toBe(false);
  });

  it('retorna false cuando startTime es invalido', () => {
    expect(isDogbleteRound('invalid', 6, 20)).toBe(false);
  });

  it('retorna false cuando startTime es string vacio', () => {
    expect(isDogbleteRound('', 6, 20)).toBe(false);
  });
});
