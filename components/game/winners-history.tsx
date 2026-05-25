'use client';

import { forwardRef, useImperativeHandle, useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import { useWinnersHistory, type WinnerRecord } from '@/lib/hooks/use-winners-history';

interface WinnersHistoryProps {
  limit?: number;
}

export interface WinnersHistoryRef {
  addPendingWinner: () => void;
}

export const WinnersHistory = forwardRef<WinnersHistoryRef, WinnersHistoryProps>(
  function WinnersHistory({ limit = 20 }, ref) {
    const { winners, isLoading, addPendingWinner } = useWinnersHistory(limit);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);

    useImperativeHandle(
      ref,
      () => ({
        addPendingWinner,
      }),
      [addPendingWinner],
    );

    const checkScroll = () => {
      const container = scrollContainerRef.current;
      if (container) {
        setCanScrollLeft(container.scrollLeft > 0);
        setCanScrollRight(
          container.scrollLeft < container.scrollWidth - container.clientWidth - 10,
        );
      }
    };

    useEffect(() => {
      checkScroll();
      const container = scrollContainerRef.current;
      if (container) {
        container.addEventListener('scroll', checkScroll);
        return () => container.removeEventListener('scroll', checkScroll);
      }
    }, [winners]);

    const scroll = (direction: 'left' | 'right') => {
      const container = scrollContainerRef.current;
      if (container) {
        container.scrollBy({
          left: direction === 'left' ? -250 : 250,
          behavior: 'smooth',
        });
      }
    };

    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin h-5 w-5 border-2 border-gray-600 border-t-yellow-500 rounded-full" />
        </div>
      );
    }

    if (winners.length === 0) {
      return (
        <div className="text-center py-4">
          <p className="text-gray-500 text-sm">Sin resultados aún</p>
        </div>
      );
    }

    return (
      <div className="w-full">
        {/* Header */}
        <div className="flex items-center justify-between px-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-yellow-500 text-sm">🏆</span>
            <span className="text-gray-300 text-sm font-medium uppercase tracking-wide">
              Últimos Ganadores
            </span>
            <span className="text-yellow-500 text-sm">🏆</span>
          </div>
        </div>

        {/* Lista */}
        <div className="relative">
          {/* Botones de scroll */}
          {canScrollLeft && (
            <button
              onClick={() => scroll('left')}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-gray-800/90 hover:bg-gray-700 border border-gray-600 rounded-full flex items-center justify-center text-gray-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          )}
          {canScrollRight && (
            <button
              onClick={() => scroll('right')}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-gray-800/90 hover:bg-gray-700 border border-gray-600 rounded-full flex items-center justify-center text-gray-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          )}

          {/* Fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-8 bg-linear-to-r from-[#1a1a2e] to-transparent pointer-events-none z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-linear-to-l from-[#1a1a2e] to-transparent pointer-events-none z-10" />

          {/* Scroll container */}
          <div ref={scrollContainerRef} className="overflow-x-auto scrollbar-hide py-2 px-2">
            <div className="flex gap-2">
              {winners.map((winner, index) => (
                <WinnerCard key={winner.id} winner={winner} isLatest={index === 0} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

interface WinnerCardProps {
  winner: WinnerRecord;
  isLatest?: boolean;
}

function WinnerCard({ winner, isLatest = false }: WinnerCardProps) {
  return (
    <div
      className={`
        relative flex flex-col items-center justify-center
        w-[85px] h-[100px] rounded-lg
        transition-all duration-200 hover:-translate-y-0.5
        ${
          isLatest
            ? 'bg-[#1e1e3a] border border-yellow-500/70 shadow-[0_0_12px_rgba(234,179,8,0.3)]'
            : 'bg-[#1e1e3a] border border-[#2a2a4a] hover:border-[#3a3a5a]'
        }
      `}
    >
      {/* Label ÚLTIMO */}
      {isLatest && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] font-bold text-yellow-500 bg-[#1a1a2e] px-1.5 rounded">
          ÚLTIMO
        </span>
      )}

      {/* Image */}
      <div className="relative w-14 h-14 leading-none">
        <Image
          src={encodeURI(winner.animal.image)}
          alt={winner.animal.name}
          fill
          className="object-contain"
          sizes="56px"
        />
      </div>

      {/* Nombre */}
      <div className="text-[10px] text-gray-400 truncate max-w-[75px] text-center mt-1.5">
        {winner.animal.name}
      </div>
    </div>
  );
}
