export type BalanceChangeCallback = (balance: { balance: number; balance_ves: number }) => void;

export type WinNotification = {
  animal_name: string;
  bet_amount: number;
  win_amount: number;
  multiplier: number;
  currency?: 'USD' | 'VES';
};

export type WinNotificationCallback = (win: WinNotification) => void;

export interface IBalanceSubscriptionPort {
  subscribeToBalanceChanges(userId: string, callback: BalanceChangeCallback): () => void;
  subscribeToWinNotifications(userId: string, callback: WinNotificationCallback): () => void;
}
