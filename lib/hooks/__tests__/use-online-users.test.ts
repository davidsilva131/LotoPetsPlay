import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useOnlineUsers } from '../use-online-users';
import { InMemoryPresenceAdapter } from '@/src/infrastructure/repositories/InMemoryPresenceAdapter';

describe('useOnlineUsers', () => {
  it('retorna 0 usuarios inicialmente', () => {
    const adapter = new InMemoryPresenceAdapter();
    const { result } = renderHook(() => useOnlineUsers(adapter));
    expect(result.current.onlineCount).toBe(0);
  });

  it('actualiza conteo cuando cambia presencia', async () => {
    const adapter = new InMemoryPresenceAdapter();
    const { result } = renderHook(() => useOnlineUsers(adapter));

    adapter.setUsers(3);

    await waitFor(() => {
      expect(result.current.onlineCount).toBe(3);
    });
  });
});
