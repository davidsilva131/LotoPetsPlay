'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useDraggable } from '@/lib/hooks/use-draggable';
import { useDogbletePositionStore } from '@/lib/store/dogblete-position-store';
import { useDogbletePool } from '@/lib/hooks/use-dogblete-pool';
import { formatUSD } from '@/lib/utils/currency';
import { cn } from '@/lib/utils';
import { DogbleteDrawer } from './dogblete-drawer';

const FAB_SIZE = 56;
const INITIAL_MARGIN = 16;

export function DogbleteFab() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const x = useDogbletePositionStore((s) => s.x);
  const y = useDogbletePositionStore((s) => s.y);
  const setPosition = useDogbletePositionStore((s) => s.setPosition);
  const position = { x, y };

  const { displayUsd, lastResetReason } = useDogbletePool();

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

  const wasResetRecently = lastResetReason !== null && lastResetReason !== undefined;

  return (
    <>
      <DogbleteDrawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen} />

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
          'flex flex-col items-center justify-center',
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
          width={28}
          height={28}
          className="relative z-10 size-7 object-contain drop-shadow-md"
          priority
        />

        <span className="relative z-10 text-[9px] font-black text-red-passion leading-none drop-shadow-sm">
          {formatUSD(displayUsd)}
        </span>

        {!isDrawerOpen && (
          <span
            className={cn(
              'absolute -top-0.5 -right-0.5 z-20 size-3 rounded-full shadow-lg animate-pulse',
              wasResetRecently ? 'bg-yellow-300' : 'bg-green-500 shadow-green-500/50',
            )}
          />
        )}
      </button>
    </>
  );
}
