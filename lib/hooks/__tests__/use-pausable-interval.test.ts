import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePausableInterval } from '../use-pausable-interval';

describe('usePausableInterval', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ejecuta el callback periodicamente', () => {
    const callback = vi.fn();

    renderHook(() => usePausableInterval(callback, 1000));

    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('pausa en pagehide y reanuda en pageshow con persisted', () => {
    const callback = vi.fn();

    renderHook(() => usePausableInterval(callback, 1000));

    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(1);

    // Simular pagehide
    window.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(3000);
    expect(callback).toHaveBeenCalledTimes(1);

    // Simular pageshow con persisted
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('actualiza el callback sin reiniciar el intervalo', () => {
    const callback1 = vi.fn();
    const callback2 = vi.fn();

    const { rerender } = renderHook(({ cb }) => usePausableInterval(cb, 1000), {
      initialProps: { cb: callback1 },
    });

    vi.advanceTimersByTime(1000);
    expect(callback1).toHaveBeenCalledTimes(1);
    expect(callback2).not.toHaveBeenCalled();

    rerender({ cb: callback2 });

    vi.advanceTimersByTime(1000);
    expect(callback1).toHaveBeenCalledTimes(1);
    expect(callback2).toHaveBeenCalledTimes(1);
  });

  it('limpia el intervalo al desmontar', () => {
    const callback = vi.fn();

    const { unmount } = renderHook(() => usePausableInterval(callback, 1000));

    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(1);

    unmount();

    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(1); // No se ejecuta después de desmontar
  });
});
