import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useExchangeRate } from '../use-exchange-rate';

const mockFetchRate = vi.fn();

vi.mock('@/lib/store/exchange-rate-store', () => ({
  useExchangeRateStore: vi.fn((selector: (state: Record<string, unknown>) => unknown) => {
    const state = {
      rate: 36.5,
      isLoading: false,
      error: null,
      fetchRate: mockFetchRate,
    };
    return selector(state);
  }),
}));

describe('useExchangeRate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna rate del store', () => {
    const { result } = renderHook(() => useExchangeRate());

    expect(result.current.rate).toBe(36.5);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('llama fetchRate al montar', () => {
    renderHook(() => useExchangeRate());

    expect(mockFetchRate).toHaveBeenCalledTimes(1);
  });
});
