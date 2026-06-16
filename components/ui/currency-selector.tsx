'use client';

import { useAuthStore } from '@/lib/store/auth-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { type Currency } from '@/lib/utils/currency';
import { cn } from '@/lib/utils';

interface CurrencyOption {
  value: Currency;
  display: string;
  label: string;
  symbol: string;
  flag: string;
  disabled?: boolean;
  disabledReason?: string;
}

interface Props {
  className?: string;
  variant?: 'navbar' | 'profile';
  balance?: string;
}

export function CurrencySelector({ className, variant = 'navbar', balance }: Props) {
  const activeCurrency = useAuthStore((s) => s.activeCurrency);
  const setActiveCurrency = useAuthStore((s) => s.setActiveCurrency);
  const rate = useExchangeRateStore((s) => s.rate);

  const currencies: CurrencyOption[] = [
    {
      value: 'USD',
      display: 'USD',
      label: 'Dólar',
      symbol: '$',
      flag: '🇺🇸',
    },
    {
      value: 'VES',
      display: 'Bs',
      label: 'Bolívar',
      symbol: 'Bs.',
      flag: '🇻🇪',
      disabled: rate === null,
      disabledReason: 'Tasa de cambio no disponible',
    },
  ];

  const handleChange = (value: string) => {
    setActiveCurrency(value as Currency);
  };

  const triggerClasses =
    variant === 'navbar'
      ? cn(
          'h-9 px-3 text-xs md:text-sm font-semibold rounded-full',
          'bg-white/10 backdrop-blur-md border border-white/20 text-white',
          'hover:bg-white/20 hover:text-white',
          'focus:ring-2 focus:ring-yellow-sun/40',
          '[&>span]:line-clamp-1',
        )
      : cn(
          'h-10 px-3 text-sm font-semibold rounded-full',
          'bg-white/10 backdrop-blur-md border border-white/20 text-white',
          'hover:bg-white/20 hover:text-white',
          'focus:ring-2 focus:ring-yellow-sun/40',
          '[&>span]:line-clamp-1',
        );

  return (
    <Select value={activeCurrency} onValueChange={handleChange}>
      <SelectTrigger className={cn(triggerClasses, className)} aria-label="Selector de moneda">
        <SelectValue>
          {(() => {
            const current = currencies.find((c) => c.value === activeCurrency);
            return (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true">{current?.flag}</span>
                {balance ? <span className="sm:hidden font-semibold">{balance}</span> : null}
                <span className={cn('font-semibold', balance && 'max-sm:hidden')}>
                  {current?.display ?? activeCurrency}
                </span>
              </span>
            );
          })()}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {currencies.map((currency) => (
          <SelectItem
            key={currency.value}
            value={currency.value}
            disabled={currency.disabled}
            className="cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span aria-hidden="true">{currency.flag}</span>
              <span className="font-semibold">{currency.display}</span>
              <span className="text-muted-foreground text-xs">— {currency.label}</span>
            </div>
            {currency.disabled && currency.disabledReason && (
              <span className="block text-[10px] text-muted-foreground ml-6">
                {currency.disabledReason}
              </span>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
