export interface IBalanceQueryPort {
  getBalance(userId: string): Promise<{ balance: number; balance_ves: number }>;
}
