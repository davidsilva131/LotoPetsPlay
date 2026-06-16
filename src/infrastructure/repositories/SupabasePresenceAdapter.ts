import { supabase } from '@/src/infrastructure/config/supabase';
import type { IPresencePort } from '@/domain/repositories/IPresencePort';

export class SupabasePresenceAdapter implements IPresencePort {
  private channelName = 'online-users';
  private channel?: ReturnType<typeof supabase.channel>;
  private isSubscribed = false;
  private listeners: Array<(count: number) => void> = [];

  private async ensureChannel() {
    if (this.channel) return;

    this.channel = supabase.channel(this.channelName);

    this.channel.on('presence', { event: 'sync' }, () => {
      if (!this.channel) return;
      const state = this.channel.presenceState();
      const count = Object.keys(state).length;
      this.listeners.forEach((cb) => cb(count));
    });

    await this.channel.subscribe();
    this.isSubscribed = true;
  }

  getOnlineCount(): number {
    if (!this.channel || !this.isSubscribed) return 0;
    const state = this.channel.presenceState();
    return Object.keys(state).length;
  }

  async trackPresence(): Promise<void> {
    await this.ensureChannel();
    if (this.isSubscribed) {
      await this.channel!.track({ online_at: new Date().toISOString() });
    }
  }

  subscribeToPresenceChanges(callback: (count: number) => void): () => void {
    this.listeners.push(callback);

     
    this.ensureChannel().then(() => {
      if (this.channel && this.isSubscribed) {
        const state = this.channel.presenceState();
        callback(Object.keys(state).length);
      }
    });

    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
      if (this.listeners.length === 0 && this.channel) {
        supabase.removeChannel(this.channel);
        this.channel = undefined;
        this.isSubscribed = false;
      }
    };
  }
}
