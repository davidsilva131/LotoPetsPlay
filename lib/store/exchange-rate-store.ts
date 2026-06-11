import { create } from 'zustand';

interface ExchangeRateState {
  rate: number | null;
  isLoading: boolean;
  error: string | null;
  fetchedAt: Date | null;
  fetchRate: () => Promise<void>;
}

export const useExchangeRateStore = create<ExchangeRateState>((set) => ({
  rate: null,
  isLoading: false,
  error: null,
  fetchedAt: null,
  fetchRate: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/exchange-rate');
      const data = await res.json();
      set({
        rate: data.rate ?? null,
        isLoading: false,
        fetchedAt: new Date(),
      });
    } catch {
      set({ error: 'Error fetching exchange rate', isLoading: false });
    }
  },
}));
