import { describe, it, expect, beforeEach } from 'vitest';
import { useDogbletePoolStore } from '../dogblete-pool-store';
import type { DogbletePool } from '@/src/domain/entities/DogbletePool';

describe('useDogbletePoolStore', () => {
  beforeEach(() => {
    useDogbletePoolStore.getState().reset();
  });

  it('tiene estado inicial correcto', () => {
    const state = useDogbletePoolStore.getState();

    expect(state.poolUsd).toBe(0);
    expect(state.poolVes).toBe(0);
    expect(state.displayUsd).toBe(0);
    expect(state.displayVes).toBe(0);
    expect(state.nextDogblete).toBeNull();
    expect(state.lastResetAt).toBeNull();
    expect(state.lastResetReason).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('setPool actualiza datos de la piscina', () => {
    const pool: DogbletePool = {
      id: 'pool-1',
      poolUsd: 100,
      poolVes: 5000,
      status: 'active',
      lastResetAt: new Date('2026-06-12T20:00:00Z'),
      lastResetReason: 'normal_perro_win',
      createdAt: new Date('2026-06-12T00:00:00Z'),
    };

    useDogbletePoolStore.getState().setPool(pool);
    const state = useDogbletePoolStore.getState();

    expect(state.poolUsd).toBe(100);
    expect(state.poolVes).toBe(5000);
    expect(state.lastResetReason).toBe('normal_perro_win');
    expect(state.lastResetAt).toEqual(new Date('2026-06-12T20:00:00Z'));
  });

  it('updateDisplay recalcula montos en USD y VES', () => {
    useDogbletePoolStore.getState().setPool({
      id: 'pool-1',
      poolUsd: 100,
      poolVes: 5000,
      status: 'active',
      lastResetAt: new Date(),
      createdAt: new Date(),
    });

    useDogbletePoolStore.getState().updateDisplay(50);
    const state = useDogbletePoolStore.getState();

    expect(state.displayUsd).toBe(200);
    expect(state.displayVes).toBe(10000);
  });

  it('setNextDogblete actualiza la fecha del próximo sorteo', () => {
    const nextDate = new Date('2026-06-14T20:00:00Z');

    useDogbletePoolStore.getState().setNextDogblete(nextDate);

    expect(useDogbletePoolStore.getState().nextDogblete).toEqual(nextDate);
  });

  it('setLoading y setError actualizan estado de carga', () => {
    useDogbletePoolStore.getState().setLoading(true);
    expect(useDogbletePoolStore.getState().isLoading).toBe(true);

    useDogbletePoolStore.getState().setError('Error de red');
    expect(useDogbletePoolStore.getState().error).toBe('Error de red');
  });

  it('reset vuelve al estado inicial', () => {
    useDogbletePoolStore.getState().setPool({
      id: 'pool-1',
      poolUsd: 100,
      poolVes: 5000,
      status: 'active',
      lastResetAt: new Date(),
      createdAt: new Date(),
    });
    useDogbletePoolStore.getState().setNextDogblete(new Date());
    useDogbletePoolStore.getState().setError('error');

    useDogbletePoolStore.getState().reset();
    const state = useDogbletePoolStore.getState();

    expect(state.poolUsd).toBe(0);
    expect(state.poolVes).toBe(0);
    expect(state.nextDogblete).toBeNull();
    expect(state.error).toBeNull();
  });
});
