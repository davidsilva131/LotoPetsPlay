import { describe, it, expect, vi } from 'vitest';
import { InMemoryPresenceAdapter } from '../InMemoryPresenceAdapter';

describe('InMemoryPresenceAdapter', () => {
  it('retorna 0 usuarios inicialmente', () => {
    const adapter = new InMemoryPresenceAdapter();
    expect(adapter.getOnlineCount()).toBe(0);
  });

  it('trackPresence incrementa el contador', async () => {
    const adapter = new InMemoryPresenceAdapter();
    await adapter.trackPresence();
    expect(adapter.getOnlineCount()).toBe(1);
  });

  it('subscribeToPresenceChanges recibe cambios', () => {
    const adapter = new InMemoryPresenceAdapter();
    const callback = vi.fn();
    adapter.subscribeToPresenceChanges(callback);
    adapter.setUsers(5);
    expect(callback).toHaveBeenCalledWith(5);
  });
});
