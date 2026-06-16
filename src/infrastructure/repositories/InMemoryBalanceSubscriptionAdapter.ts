import type {
  IBalanceSubscriptionPort,
  WinNotificationCallback,
  BalanceChangeCallback,
} from '@/domain/repositories/IBalanceSubscriptionPort';

export class InMemoryBalanceSubscriptionAdapter implements IBalanceSubscriptionPort {
  private balanceListeners: Array<{ userId: string; callback: BalanceChangeCallback }> = [];
  private winListeners: Array<{ userId: string; callback: WinNotificationCallback }> = [];
  private balanceInterval: ReturnType<typeof setInterval> | null = null;
  private winInterval: ReturnType<typeof setInterval> | null = null;

  setBalance(userId: string, balance: { balance: number; balance_ves: number }) {
    this.balanceListeners.filter((l) => l.userId === userId).forEach((l) => l.callback(balance));
  }

  sendWin(userId: string, win: Parameters<WinNotificationCallback>[0]) {
    this.winListeners.filter((l) => l.userId === userId).forEach((l) => l.callback(win));
  }

  subscribeToBalanceChanges(userId: string, callback: BalanceChangeCallback): () => void {
    const listener = { userId, callback };
    this.balanceListeners.push(listener);
    return () => {
      this.balanceListeners = this.balanceListeners.filter((l) => l !== listener);
    };
  }

  subscribeToWinNotifications(userId: string, callback: WinNotificationCallback): () => void {
    const listener = { userId, callback };
    this.winListeners.push(listener);
    return () => {
      this.winListeners = this.winListeners.filter((l) => l !== listener);
    };
  }

  destroy() {
    if (this.balanceInterval) clearInterval(this.balanceInterval);
    if (this.winInterval) clearInterval(this.winInterval);
  }
}
