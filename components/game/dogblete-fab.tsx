'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePausableInterval } from '@/lib/hooks/use-pausable-interval';
import { useDraggable } from '@/lib/hooks/use-draggable';
import { useDogbletePositionStore } from '@/lib/store/dogblete-position-store';
import { cn } from '@/lib/utils';
import { DogbleteDrawer } from './dogblete-drawer';

const FAB_SIZE = 56;
const INITIAL_MARGIN = 16;

interface Props {
  initialAmount?: number;
}

export function DogbleteFab({ initialAmount = 150000.0 }: Props) {
  const [displayAmount, setDisplayAmount] = useState(initialAmount);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const x = useDogbletePositionStore((s) => s.x);
  const y = useDogbletePositionStore((s) => s.y);
  const setPosition = useDogbletePositionStore((s) => s.setPosition);
  const position = { x, y };

  usePausableInterval(() => {
    setDisplayAmount((prev) => prev + Math.random() * 100);
  }, 3000);

  const { isDragging, handlers } = useDraggable({
    position,
    setPosition,
    buttonSize: FAB_SIZE,
    onTap: () => setIsDrawerOpen(true),
    onDragStart: () => setIsDrawerOpen(false),
  });

  useEffect(() => {
    if (position.x === 0 && position.y === 0) {
      setPosition(
        window.innerWidth - FAB_SIZE - INITIAL_MARGIN,
        window.innerHeight - FAB_SIZE - INITIAL_MARGIN,
      );
    }
  }, [position.x, position.y, setPosition]);

  return (
    <>
      <DogbleteDrawer
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        displayAmount={displayAmount}
      />

      <button
        {...handlers}
        style={{
          left: position.x,
          top: position.y,
          width: FAB_SIZE,
          height: FAB_SIZE,
        }}
        className={cn(
          'fixed z-50 rounded-full touch-none select-none',
          'bg-linear-to-br from-yellow-sun via-yellow-400 to-orange-fire',
          'border-2 border-yellow-200 shadow-xl shadow-black/20',
          'flex items-center justify-center',
          'transition-transform duration-150 ease-out',
          !isDrawerOpen && 'animate-pulse-subtle',
          isDragging && 'scale-95 cursor-grabbing',
          !isDragging && 'cursor-grab hover:scale-105',
        )}
        aria-label="Ver Dogblete"
        type="button"
      >
        <span className="absolute inset-0 rounded-full overflow-hidden">
          <span className="absolute inset-0 bg-linear-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
        </span>

        <Image
          src="/assets/LotoPetsPlay.svg"
          alt="Dogblete"
          width={36}
          height={36}
          className="relative z-10 size-9 object-contain drop-shadow-md"
          priority
        />

        {!isDrawerOpen && (
          <span className="absolute -top-0.5 -right-0.5 z-20 size-3 rounded-full bg-green-500 shadow-lg shadow-green-500/50 animate-pulse" />
        )}
      </button>
    </>
  );
}
