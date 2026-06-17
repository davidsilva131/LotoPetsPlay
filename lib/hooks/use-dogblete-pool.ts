'use client';

import { useEffect } from 'react';
import { useShallow } from 'zustand/shallow';
import { useDogbletePoolStore } from '@/lib/store/dogblete-pool-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import { dogbletePoolRepository } from '@/src/infrastructure/di/container';
import type { IDogbletePoolRepository } from '@/src/domain/repositories/IDogbletePoolRepository';

function calculateNextDogblete(dogbleteDay: number, dogbleteHour: number): Date {
  const now = new Date();
  const next = new Date(now);

  const currentDay = next.getDay();
  const daysUntilDogblete = (dogbleteDay - currentDay + 7) % 7;

  next.setDate(next.getDate() + daysUntilDogblete);
  next.setHours(dogbleteHour, 0, 0, 0);

  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 7);
  }

  return next;
}

export function useDogbletePool(
  dogbleteDay: number = 6,
  dogbleteHour: number = 20,
  repository: IDogbletePoolRepository = dogbletePoolRepository,
) {
  const rate = useExchangeRateStore((s) => s.rate);
  const setPool = useDogbletePoolStore((s) => s.setPool);
  const updateDisplay = useDogbletePoolStore((s) => s.updateDisplay);
  const setNextDogblete = useDogbletePoolStore((s) => s.setNextDogblete);
  const setLoading = useDogbletePoolStore((s) => s.setLoading);
  const setError = useDogbletePoolStore((s) => s.setError);

  const poolData = useDogbletePoolStore(
    useShallow((s) => ({
      poolUsd: s.poolUsd,
      poolVes: s.poolVes,
      displayUsd: s.displayUsd,
      displayVes: s.displayVes,
      nextDogblete: s.nextDogblete,
      lastResetAt: s.lastResetAt,
      lastResetReason: s.lastResetReason,
      isLoading: s.isLoading,
      error: s.error,
    })),
  );

  useEffect(() => {
    setLoading(true);
    setError(null);
    setNextDogblete(calculateNextDogblete(dogbleteDay, dogbleteHour));

    const fetchPool = async () => {
      try {
        const pool = await repository.getActivePool();
        setPool(pool);

        if (rate !== null) {
          updateDisplay(rate);
        }
      } catch {
        setError('Error al cargar la piscina del Dogblete');
      } finally {
        setLoading(false);
      }
    };

    fetchPool();

    const unsubscribe = repository.subscribeToPoolChanges((pool) => {
      setPool(pool);
      if (rate !== null) {
        updateDisplay(rate);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [
    repository,
    setPool,
    updateDisplay,
    setNextDogblete,
    setLoading,
    setError,
    rate,
    dogbleteDay,
    dogbleteHour,
  ]);

  useEffect(() => {
    if (rate !== null) {
      updateDisplay(rate);
    }
  }, [rate, updateDisplay]);

  return poolData;
}
