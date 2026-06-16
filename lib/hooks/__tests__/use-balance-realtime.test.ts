import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useBalanceRealtime } from '../use-balance-realtime';
import { InMemoryBalanceQueryAdapter } from '@/src/infrastructure/repositories/InMemoryBalanceQueryAdapter';
import { InMemoryBalanceSubscriptionAdapter } from '@/src/infrastructure/repositories/InMemoryBalanceSubscriptionAdapter';

vi.mock('@/lib/store/auth-store', () => ({
  useAuthStore: Object.assign(
    (selector: (s: Record<string, unknown>) => unknown) => {
      const store = {
        user: { id: 'user-1', email: 'test@test.com' },
        setUser: vi.fn(),
        activeCurrency: 'USD',
      };
      return selector(store as unknown as Record<string, unknown>);
    },
    { getState: () => ({ user: { id: 'user-1' }, setUser: vi.fn(), activeCurrency: 'USD' }) },
  ),
}));

vi.mock('@/lib/store/exchange-rate-store', () => ({
  useExchangeRateStore: () => ({ rate: 36.5 }),
}));

describe('useBalanceRealtime', () => {
  it('retorna refreshBalance function', () => {
    const balanceQuery = new InMemoryBalanceQueryAdapter();
    const balanceSubscription = new InMemoryBalanceSubscriptionAdapter();

    const { result } = renderHook(() => useBalanceRealtime(balanceQuery, balanceSubscription));

    expect(result.current).toHaveProperty('refreshBalance');
    expect(typeof result.current.refreshBalance).toBe('function');
  });
});
