'use client';

import { useEffect } from 'react';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';

export function useExchangeRate() {
  const fetchRate = useExchangeRateStore((s) => s.fetchRate);
  const rate = useExchangeRateStore((s) => s.rate);
  const isLoading = useExchangeRateStore((s) => s.isLoading);
  const error = useExchangeRateStore((s) => s.error);

  useEffect(() => {
    fetchRate();
  }, [fetchRate]);

  return { rate, isLoading, error };
}
