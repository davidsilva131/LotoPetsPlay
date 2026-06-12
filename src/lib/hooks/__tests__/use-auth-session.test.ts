import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AuthSession } from '@/domain/entities/AuthSession';

const mockSession: AuthSession = {
  userId: 'user-1',
  email: 'test@example.com',
  accessToken: 'access-token-123',
  expiresAt: Math.floor(Date.now() / 1000) + 3600,
  createdAt: new Date().toISOString(),
  userMetadata: { first_name: 'Test', last_name: 'User' },
};

describe('persistSessionTimers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    const store: Record<string, string> = {};
    const mockStorage = {
      getItem: vi.fn((key: string) => store[key] ?? null),
      setItem: vi.fn((key: string, value: string) => {
        store[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        delete store[key];
      }),
      clear: vi.fn(() => {
        Object.keys(store).forEach((k) => delete store[k]);
      }),
    };
    Object.defineProperty(mockStorage, 'length', { get: () => Object.keys(store).length });
    Object.defineProperty(mockStorage, 'key', {
      value: vi.fn((i: number) => Object.keys(store)[i] ?? null),
    });
    Object.defineProperty(global, 'localStorage', { value: mockStorage, writable: true });
    Object.defineProperty(global, 'window', {
      value: { localStorage: mockStorage },
      writable: true,
    });
  });

  it('escribe session_start_time cuando no existe', async () => {
    const { persistSessionTimers } = await import('@/lib/hooks/use-auth-session');
    persistSessionTimers(mockSession);
    expect(global.localStorage.setItem).toHaveBeenCalledWith(
      'session_start_time',
      expect.stringMatching(/^\d+$/),
    );
  });

  it('escribe session_expires_at cuando expiresAt es provided', async () => {
    const { persistSessionTimers } = await import('@/lib/hooks/use-auth-session');
    persistSessionTimers(mockSession);
    expect(global.localStorage.setItem).toHaveBeenCalledWith(
      'session_expires_at',
      expect.any(String),
    );
  });

  it('NO sobreescribe session_start_time si ya existe (idempotencia)', async () => {
    global.localStorage.getItem = vi.fn(() => '1700000000000');
    const { persistSessionTimers } = await import('@/lib/hooks/use-auth-session');
    persistSessionTimers(mockSession);
    const setItemCalls = (global.localStorage.setItem as unknown as ReturnType<typeof vi.fn>).mock
      .calls;
    const sessionStartCalls = setItemCalls.filter(([key]) => key === 'session_start_time');
    expect(sessionStartCalls).toHaveLength(0);
  });

  it('NO escribe session_expires_at si expiresAt es null', async () => {
    const { persistSessionTimers } = await import('@/lib/hooks/use-auth-session');
    const sessionWithoutExpiry: AuthSession = { ...mockSession, expiresAt: null };
    persistSessionTimers(sessionWithoutExpiry);
    const setItemCalls = (global.localStorage.setItem as unknown as ReturnType<typeof vi.fn>).mock
      .calls;
    const expiresCalls = setItemCalls.filter(([key]) => key === 'session_expires_at');
    expect(expiresCalls).toHaveLength(0);
  });

  it('el timestamp escrito es un numero valido de milisegundos', async () => {
    const { persistSessionTimers } = await import('@/lib/hooks/use-auth-session');
    const beforeCall = Date.now();
    persistSessionTimers(mockSession);
    const afterCall = Date.now();
    const setItemCall = (
      global.localStorage.setItem as unknown as ReturnType<typeof vi.fn>
    ).mock.calls.find(([key]) => key === 'session_start_time');
    expect(setItemCall).toBeDefined();
    const [, value] = setItemCall ?? [];
    const writtenTimestamp = parseInt(value ?? '0', 10);
    expect(writtenTimestamp).toBeGreaterThanOrEqual(beforeCall);
    expect(writtenTimestamp).toBeLessThanOrEqual(afterCall);
  });
});
