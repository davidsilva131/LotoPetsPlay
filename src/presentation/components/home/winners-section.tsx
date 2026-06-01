'use client';

import Image from 'next/image';
import { useWinnersHistory } from '@/lib/hooks/use-winners-history';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export function WinnersSectionComponent() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const { winners, isLoading, error } = useWinnersHistory(10, { enabled: isDesktop });

  return (
    <aside
      className="hidden md:block w-full max-w-lg md:max-w-xl lg:w-152 lg:max-w-152"
      aria-labelledby="winners-title"
    >
      <Card className="bg-black/25 border-2 border-yellow-sun/80 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <h2 id="winners-title" className="text-yellow-sun text-2xl font-bold text-center">
            Últimos ganadores
          </h2>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div
              className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4"
              aria-label="Cargando ultimos ganadores"
            >
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-full aspect-square rounded-xl border border-white/10 bg-white/5 animate-pulse"
                />
              ))}
            </div>
          ) : winners.length === 0 ? (
            <div className="text-center">
              <p className="text-white/80 text-sm">Aún no hay resultados.</p>
              {error ? <p className="text-white/60 text-xs mt-1">{error}</p> : null}
            </div>
          ) : (
            <ul
              className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4"
              aria-label="Últimos 10 números ganadores"
            >
              {winners.map((winner, index) => (
                <li
                  key={winner.id}
                  className={
                    'relative aspect-square min-w-0 rounded-xl border bg-white/5 p-1.5 sm:p-2 flex items-center justify-center ' +
                    (index === 0
                      ? 'border-yellow-sun/70 shadow-[0_0_18px_rgba(242,210,49,0.22)]'
                      : 'border-white/10 hover:border-white/20')
                  }
                >
                  {index === 0 ? (
                    <span className="absolute -top-2 text-[10px] font-bold text-yellow-sun bg-black/60 border border-yellow-sun/40 px-2 py-0.5 rounded-full">
                      ULTIMO
                    </span>
                  ) : null}

                  <div className="relative w-full h-full">
                    <Image
                      src={winner.animal.image}
                      alt={winner.animal.name}
                      fill
                      className="object-contain"
                      sizes="200px"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </aside>
  );
}
