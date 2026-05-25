'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface JackpotDisplayProps {
  amount?: number;
  currency?: string;
}

export function JackpotDisplay({ amount = 150000.0, currency = 'USD' }: JackpotDisplayProps) {
  const [displayAmount, setDisplayAmount] = useState(amount);
  const [isExpanded, setIsExpanded] = useState(false);

  // Animación del contador
  useEffect(() => {
    const interval = setInterval(() => {
      setDisplayAmount((prev) => prev + Math.random() * 100);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className="fixed top-1/2 -translate-y-1/2 right-0 z-30 flex items-center">
      {/* Panel expandible */}
      <div
        className={`
          transition-all duration-300 ease-in-out overflow-hidden
          ${isExpanded ? 'max-w-[280px] md:max-w-[320px] opacity-100' : 'max-w-0 opacity-0'}
        `}
      >
        <div className="relative mr-1">
          {/* Fondo con gradiente y brillo */}
          <div className="bg-linear-to-br from-yellow-400 via-yellow-500 to-yellow-600 rounded-xl md:rounded-2xl shadow-2xl border-2 md:border-4 border-yellow-300 p-3 md:p-6 min-w-[200px] md:min-w-[280px] relative overflow-hidden">
            {/* Efecto de brillo animado */}
            <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/30 to-transparent animate-shimmer" />

            {/* Botón cerrar */}
            <button
              onClick={() => setIsExpanded(false)}
              className="absolute top-1 right-1 md:top-2 md:right-2 z-20 w-6 h-6 md:w-8 md:h-8 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-colors shadow-lg"
              aria-label="Cerrar jackpot"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-4 h-4 md:w-5 md:h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Contenido */}
            <div className="relative z-10 text-center">
              <div className="flex items-center justify-center gap-1 md:gap-2 mb-1 md:mb-2">
                <div className="w-8 h-8 md:w-12 md:h-12 relative shrink-0">
                  <Image
                    src="/assets/LotoPetsPlay.svg"
                    alt=""
                    width={48}
                    height={48}
                    className="drop-shadow-lg w-full h-full object-contain"
                  />
                </div>
                <h3 className="text-lg md:text-2xl font-black text-red-600 drop-shadow-md uppercase tracking-wide">
                  Jackpot
                </h3>
              </div>

              <div className="bg-linear-to-b from-red-600 to-red-700 rounded-lg md:rounded-xl p-2 md:p-4 shadow-inner">
                <p className="text-xl md:text-3xl font-black text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tight animate-pulse">
                  {formatCurrency(displayAmount)}
                </p>
              </div>

              <div className="mt-1.5 md:mt-3 flex items-center justify-center gap-1 md:gap-2">
                <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/50" />
                <p className="text-[10px] md:text-sm font-bold text-red-700 drop-shadow">
                  ¡En vivo ahora!
                </p>
              </div>
            </div>

            {/* Decoración de estrellas */}
            <div className="absolute top-2 left-2 text-yellow-200 animate-spin-slow text-xs md:text-base">
              ⭐
            </div>
            <div
              className="absolute bottom-2 left-2 text-yellow-200 animate-spin-slow text-xs md:text-base"
              style={{ animationDelay: '2s' }}
            >
              ⭐
            </div>
          </div>
        </div>
      </div>

      {/* Botón del Jackpot (siempre visible cuando está colapsado) */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          group relative flex flex-col items-center justify-center
          bg-linear-to-b from-yellow-400 via-yellow-500 to-yellow-600
          hover:from-yellow-300 hover:via-yellow-400 hover:to-yellow-500
          border-2 border-yellow-300 shadow-lg hover:shadow-xl
          transition-all duration-300
          ${
            isExpanded
              ? 'w-8 h-16 md:w-10 md:h-20 rounded-l-lg'
              : 'w-12 h-24 md:w-14 md:h-28 rounded-l-xl animate-pulse-subtle'
          }
        `}
        aria-label={isExpanded ? 'Cerrar jackpot' : 'Ver jackpot'}
      >
        {/* Efecto de brillo */}
        <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/20 to-transparent rounded-l-lg animate-shimmer" />

        {/* Icono y texto vertical */}
        <div className="relative z-10 flex flex-col items-center gap-1">
          {!isExpanded && (
            <>
              <span className="text-lg md:text-xl">🏆</span>
              <span
                className="text-[10px] md:text-xs font-black text-red-700 writing-vertical"
                style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
              >
                JACKPOT
              </span>
            </>
          )}
          {isExpanded && (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 md:w-5 md:h-5 text-red-700"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          )}
        </div>

        {/* Indicador de premio en vivo */}
        {!isExpanded && (
          <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 md:w-3 md:h-3 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/50" />
        )}
      </button>
    </div>
  );
}
