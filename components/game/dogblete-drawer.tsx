'use client';

import Image from 'next/image';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import { formatUSD, formatVES, usdToVes } from '@/lib/utils/currency';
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
  displayAmount: number;
}

export function DogbleteDrawer({ open, onOpenChange, displayAmount }: Props) {
  const rate = useExchangeRateStore((s) => s.rate);
  const vesEquivalent = rate ? usdToVes(displayAmount, rate) : null;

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
              {formatUSD(displayAmount)}
            </p>
            {vesEquivalent !== null && (
              <p className="text-sm md:text-base font-bold text-yellow-100/90 mt-1">
                {formatVES(vesEquivalent)}
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="size-2.5 rounded-full bg-green-500 shadow-lg shadow-green-500/50 animate-pulse" />
            <p className="text-xs md:text-sm font-bold text-red-passion drop-shadow">
              ¡En vivo ahora!
            </p>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
