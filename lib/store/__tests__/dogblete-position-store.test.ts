import { describe, it, expect } from 'vitest';
import { useDogbletePositionStore } from '../dogblete-position-store';

describe('useDogbletePositionStore', () => {
  it('tiene posicion inicial en el origen', () => {
    const state = useDogbletePositionStore.getState();

    expect(state.x).toBe(0);
    expect(state.y).toBe(0);
  });

  it('setPosition actualiza x e y', () => {
    const { setPosition } = useDogbletePositionStore.getState();

    setPosition(100, 250);

    const state = useDogbletePositionStore.getState();
    expect(state.x).toBe(100);
    expect(state.y).toBe(250);
  });

  it('resetPosition vuelve a la posicion inicial', () => {
    const { setPosition, resetPosition } = useDogbletePositionStore.getState();

    setPosition(100, 250);
    resetPosition();

    const state = useDogbletePositionStore.getState();
    expect(state.x).toBe(0);
    expect(state.y).toBe(0);
  });
});
