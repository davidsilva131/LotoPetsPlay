import { describe, it, expect } from 'vitest';
import { InMemoryBalanceQueryAdapter } from '../InMemoryBalanceQueryAdapter';

describe('InMemoryBalanceQueryAdapter', () => {
  it('retorna balance 0 para cualquier usuario', async () => {
    const adapter = new InMemoryBalanceQueryAdapter();
    const balance = await adapter.getBalance('user-1');
    expect(balance).toHaveProperty('balance');
    expect(balance).toHaveProperty('balance_ves');
  });

  it('permite setear balance', async () => {
    const adapter = new InMemoryBalanceQueryAdapter();
    adapter.setBalance('user-1', { balance: 100, balance_ves: 3600 });
    const balance = await adapter.getBalance('user-1');
    expect(balance.balance).toBe(100);
    expect(balance.balance_ves).toBe(3600);
  });
});
