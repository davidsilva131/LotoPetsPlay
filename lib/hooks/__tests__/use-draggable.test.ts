import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useState, useCallback } from 'react';
import { useDraggable } from '../use-draggable';

const createPointerEvent = (x: number, y: number) =>
  ({
    clientX: x,
    clientY: y,
    preventDefault: vi.fn(),
    currentTarget: {
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
    },
  }) as unknown as React.PointerEvent;

function useTestDraggable(buttonSize: number, onTap?: () => void) {
  const [position, setObjectPosition] = useState({ x: 10, y: 20 });
  const setPosition = useCallback((x: number, y: number) => {
    setObjectPosition({ x, y });
  }, []);
  const draggable = useDraggable({
    position,
    setPosition,
    buttonSize,
    onTap,
  });
  return { ...draggable, position, setPosition };
}

describe('useDraggable', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 600,
    });
  });

  it('usa la posicion inicial proporcionada', () => {
    const { result } = renderHook(() => useTestDraggable(50));

    expect(result.current.position).toEqual({ x: 10, y: 20 });
  });

  it('tap corto no mueve el boton y ejecuta onTap', () => {
    const onTap = vi.fn();
    const { result } = renderHook(() => useTestDraggable(50, onTap));

    act(() => {
      result.current.handlers.onPointerDown(createPointerEvent(100, 100));
    });
    act(() => {
      result.current.handlers.onPointerUp(createPointerEvent(100, 100));
    });

    expect(onTap).toHaveBeenCalledTimes(1);
    expect(result.current.position).toEqual({ x: 10, y: 20 });
    expect(result.current.isDragging).toBe(false);
  });

  it('drag actualiza la posicion y no ejecuta onTap', () => {
    const onTap = vi.fn();
    const { result } = renderHook(() => useTestDraggable(50, onTap));

    act(() => {
      result.current.handlers.onPointerDown(createPointerEvent(100, 100));
    });
    act(() => {
      result.current.handlers.onPointerMove(createPointerEvent(120, 120));
    });

    expect(result.current.isDragging).toBe(true);

    act(() => {
      result.current.handlers.onPointerUp(createPointerEvent(120, 120));
    });

    expect(onTap).not.toHaveBeenCalled();
    expect(result.current.position).toEqual({ x: 30, y: 40 });
    expect(result.current.isDragging).toBe(false);
  });

  it('clampea la posicion al viewport', () => {
    const { result } = renderHook(() => useTestDraggable(50));

    act(() => {
      result.current.handlers.onPointerDown(createPointerEvent(100, 100));
    });
    act(() => {
      result.current.handlers.onPointerMove(createPointerEvent(1000, 1000));
    });

    expect(result.current.position.x).toBe(750);
    expect(result.current.position.y).toBe(550);
  });

  it('llama onDragStart y onDragEnd durante el arrastre', () => {
    const onDragStart = vi.fn();
    const onDragEnd = vi.fn();
    const { result } = renderHook(() =>
      useDraggable({
        position: { x: 10, y: 20 },
        setPosition: vi.fn(),
        buttonSize: 50,
        onDragStart,
        onDragEnd,
      }),
    );

    act(() => {
      result.current.handlers.onPointerDown(createPointerEvent(100, 100));
    });
    act(() => {
      result.current.handlers.onPointerMove(createPointerEvent(120, 120));
    });

    expect(onDragStart).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.handlers.onPointerUp(createPointerEvent(120, 120));
    });

    expect(onDragEnd).toHaveBeenCalledTimes(1);
  });
});
