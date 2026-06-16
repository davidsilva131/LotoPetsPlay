import type { IPresencePort } from '@/domain/repositories/IPresencePort';

export class InMemoryPresenceAdapter implements IPresencePort {
  private onlineCount = 0;
  private listeners: Array<(count: number) => void> = [];

  getOnlineCount(): number {
    return this.onlineCount;
  }

  setUsers(count: number) {
    this.onlineCount = count;
    this.listeners.forEach((cb) => cb(count));
  }

  async trackPresence(): Promise<void> {
    this.setUsers(this.onlineCount + 1);
  }

  subscribeToPresenceChanges(callback: (count: number) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }
}
