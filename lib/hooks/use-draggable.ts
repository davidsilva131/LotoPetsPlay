'use client';

import { useCallback, useRef, useState } from 'react';

interface Position {
  x: number;
  y: number;
}

interface UseDraggableOptions {
  position: Position;
  setPosition: (x: number, y: number) => void;
  buttonSize: number;
  onTap?: () => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

const DRAG_THRESHOLD = 5;

export function useDraggable({
  position,
  setPosition,
  buttonSize,
  onTap,
  onDragStart,
  onDragEnd,
}: UseDraggableOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef<{
    startPointer: Position;
    startPosition: Position;
    hasMoved: boolean;
  } | null>(null);

  const clamp = useCallback((value: number, max: number) => {
    return Math.max(0, Math.min(value, max));
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ('setPointerCapture' in e.currentTarget) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      dragState.current = {
        startPointer: { x: e.clientX, y: e.clientY },
        startPosition: { x: position.x, y: position.y },
        hasMoved: false,
      };
    },
    [position.x, position.y],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragState.current) return;

      const deltaX = e.clientX - dragState.current.startPointer.x;
      const deltaY = e.clientY - dragState.current.startPointer.y;
      const distance = Math.abs(deltaX) + Math.abs(deltaY);

      if (!dragState.current.hasMoved && distance < DRAG_THRESHOLD) {
        return;
      }

      if (!dragState.current.hasMoved) {
        dragState.current.hasMoved = true;
        setIsDragging(true);
        onDragStart?.();
      }

      const newX = clamp(
        dragState.current.startPosition.x + deltaX,
        window.innerWidth - buttonSize,
      );
      const newY = clamp(
        dragState.current.startPosition.y + deltaY,
        window.innerHeight - buttonSize,
      );

      setPosition(newX, newY);
    },
    [buttonSize, clamp, onDragStart, setPosition],
  );

  const handlePointerUp = useCallback(() => {
    if (!dragState.current) return;

    if (!dragState.current.hasMoved) {
      onTap?.();
    } else {
      onDragEnd?.();
    }

    setIsDragging(false);
    dragState.current = null;
  }, [onDragEnd, onTap]);

  const handlePointerCancel = useCallback(() => {
    if (!dragState.current) return;

    if (dragState.current.hasMoved) {
      onDragEnd?.();
    }

    setIsDragging(false);
    dragState.current = null;
  }, [onDragEnd]);

  return {
    isDragging,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
    },
  };
}
