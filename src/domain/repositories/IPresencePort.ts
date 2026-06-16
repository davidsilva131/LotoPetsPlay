export interface IPresencePort {
  getOnlineCount(): number;
  trackPresence(): Promise<void>;
  subscribeToPresenceChanges(callback: (count: number) => void): () => void;
}
