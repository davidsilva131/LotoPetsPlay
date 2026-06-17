'use client';

import Image from 'next/image';
import { useDogbletePool } from '@/lib/hooks/use-dogblete-pool';
import { useDogbleteWinners } from '@/lib/hooks/use-dogblete-winners';
import { formatUSD, formatVES } from '@/lib/utils/currency';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DogbleteDrawer({ open, onOpenChange }: Props) {
  const { displayUsd, displayVes, nextDogblete, lastResetReason } = useDogbletePool();
  const { winners, isLoading } = useDogbleteWinners(1);

  const lastWinner = winners[0];

  const statusText =
    lastResetReason === 'dogblete_win'
      ? 'Piscina distribuida'
      : lastResetReason === 'normal_perro_win'
        ? 'Piscina reseteada'
        : 'Piscina activa';

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-linear-to-br from-yellow-sun via-yellow-400 to-orange-fire border-yellow-300">
        <DrawerHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className="size-12 relative shrink-0">
              <Image
                src="/assets/LotoPetsPlay.svg"
                alt="Dogblete"
                width={48}
                height={48}
                className="object-contain drop-shadow-md size-12"
              />
            </div>
            <DrawerTitle className="text-2xl font-black text-red-passion drop-shadow-md uppercase tracking-wide">
              Dogblete
            </DrawerTitle>
          </div>
          <DrawerDescription className="sr-only">
            Información acumulada del Dogblete en tiempo real
          </DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-6 pt-2">
          <div className="bg-linear-to-b from-red-passion to-red-700 rounded-xl p-4 shadow-inner text-center relative overflow-hidden">
            <p className="text-2xl md:text-3xl font-black text-yellow-sun drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tight">
              {formatUSD(displayUsd)}
            </p>
            {displayVes > 0 && (
              <p className="text-sm md:text-base font-bold text-yellow-100/90 mt-1">
                {formatVES(displayVes)}
              </p>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {nextDogblete && (
              <div className="bg-black/20 rounded-lg p-3 text-center">
                <p className="text-xs font-bold text-red-passion uppercase tracking-wide">
                  Próximo Dogblete
                </p>
                <p className="text-sm font-bold text-black">
                  {format(nextDogblete, "EEEE d 'de' MMMM, h:mm a", { locale: es })}
                </p>
              </div>
            )}

            <div className="flex items-center justify-center gap-2">
              <span className="size-2.5 rounded-full bg-green-500 shadow-lg shadow-green-500/50 animate-pulse" />
              <p className="text-xs md:text-sm font-bold text-red-passion drop-shadow">
                {statusText}
              </p>
            </div>

            <div className="bg-black/20 rounded-lg p-3">
              <p className="text-xs font-bold text-red-passion uppercase tracking-wide mb-1">
                Último ganador
              </p>
              {isLoading ? (
                <p className="text-sm text-black/70">Cargando...</p>
              ) : lastWinner ? (
                <p className="text-sm font-bold text-black">
                  🐕 Perro — Ganado: {formatUSD(lastWinner.totalPayout)}
                </p>
              ) : (
                <p className="text-sm text-black/70">Aún no hay ganadores del Dogblete</p>
              )}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
