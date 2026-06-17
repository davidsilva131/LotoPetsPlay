import { create } from 'zustand';
import { CurrencyPair } from '@/src/domain/value-objects/CurrencyPair';
import type { DogbletePool } from '@/src/domain/entities/DogbletePool';

interface DogbletePoolState {
  poolUsd: number;
  poolVes: number;
  displayUsd: number;
  displayVes: number;
  nextDogblete: Date | null;
  lastResetAt: Date | null;
  lastResetReason: string | null;
  isLoading: boolean;
  error: string | null;
  setPool: (pool: DogbletePool | null) => void;
  updateDisplay: (rate: number) => void;
  setNextDogblete: (date: Date | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  poolUsd: 0,
  poolVes: 0,
  displayUsd: 0,
  displayVes: 0,
  nextDogblete: null,
  lastResetAt: null,
  lastResetReason: null,
  isLoading: false,
  error: null,
};

export const useDogbletePoolStore = create<DogbletePoolState>((set, get) => ({
  ...initialState,
  setPool: (pool) => {
    if (!pool) {
      set({ ...initialState });
      return;
    }

    set({
      poolUsd: pool.poolUsd,
      poolVes: pool.poolVes,
      lastResetAt: pool.lastResetAt,
      lastResetReason: pool.lastResetReason ?? null,
    });
  },
  updateDisplay: (rate) => {
    const { poolUsd, poolVes } = get();
    const pair = CurrencyPair.of(poolUsd, poolVes);

    set({
      displayUsd: pair.toUsd(rate),
      displayVes: pair.toVes(rate),
    });
  },
  setNextDogblete: (date) => set({ nextDogblete: date }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set({ ...initialState }),
}));
