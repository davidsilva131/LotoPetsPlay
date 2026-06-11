'use client';

import { useEffect } from 'react';
import { useExchangeRate } from '@/lib/hooks/use-exchange-rate';

export function ExchangeRateProvider({ children }: { children: React.ReactNode }) {
  useExchangeRate();
  return <>{children}</>;
}
