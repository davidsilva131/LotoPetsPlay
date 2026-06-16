import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePageFocus } from '../use-page-focus';

describe('usePageFocus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ejecuta onFocus cuando la ventana recibe focus', () => {
    const onFocus = vi.fn();

    renderHook(() => usePageFocus(onFocus));

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('ejecuta onFocus cuando visibilitychange es visible', () => {
    const onFocus = vi.fn();

    renderHook(() => usePageFocus(onFocus));

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('limpia los listeners al desmontar', () => {
    const onFocus = vi.fn();
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const docRemoveEventListener = vi.spyOn(document, 'removeEventListener');

    const { unmount } = renderHook(() => usePageFocus(onFocus));

    unmount();

    expect(removeEventListener).toHaveBeenCalledWith('focus', expect.any(Function));
    expect(docRemoveEventListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
  });

  it('usa siempre la ultima version del callback', () => {
    const callback1 = vi.fn();
    const callback2 = vi.fn();

    const { rerender } = renderHook(({ cb }) => usePageFocus(cb), {
      initialProps: { cb: callback1 },
    });

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(callback1).toHaveBeenCalledTimes(1);

    rerender({ cb: callback2 });

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(callback2).toHaveBeenCalledTimes(1);
    expect(callback1).toHaveBeenCalledTimes(1);
  });
});
