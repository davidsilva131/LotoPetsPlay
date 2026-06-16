import type { IBalanceQueryPort } from '@/domain/repositories/IBalanceQueryPort';

export class InMemoryBalanceQueryAdapter implements IBalanceQueryPort {
  private balances = new Map<string, { balance: number; balance_ves: number }>();

  setBalance(userId: string, balance: { balance: number; balance_ves: number }) {
    this.balances.set(userId, balance);
  }

  async getBalance(userId: string): Promise<{ balance: number; balance_ves: number }> {
    return this.balances.get(userId) ?? { balance: 0, balance_ves: 0 };
  }
}
