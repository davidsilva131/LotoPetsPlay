import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DogbletePoolRepository } from '../DogbletePoolRepository';

vi.mock('@/infrastructure/config/supabase', () => ({
  supabase: {
    from: vi.fn(),
    channel: vi.fn(),
    removeChannel: vi.fn(),
  },
}));

describe('DogbletePoolRepository', () => {
  let repo: DogbletePoolRepository;

  beforeEach(() => {
    repo = new DogbletePoolRepository();
    vi.clearAllMocks();
  });

  it('retorna null si no hay piscina activa', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { message: 'No rows' } }),
          }),
        }),
      }),
    } as never);

    const result = await repo.getActivePool();

    expect(result).toBeNull();
  });

  it('retorna la piscina activa mapeada a DogbletePool', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    const mockData = {
      id: 'pool-1',
      pool_usd: 150,
      pool_ves: 7500,
      status: 'active',
      last_reset_at: '2026-06-12T20:00:00Z',
      last_reset_reason: 'normal_perro_win',
      last_dogblete_round_id: 'round-1',
      created_at: '2026-06-12T00:00:00Z',
      updated_at: '2026-06-12T12:00:00Z',
    };

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: mockData, error: null }),
          }),
        }),
      }),
    } as never);

    const result = await repo.getActivePool();

    expect(result).not.toBeNull();
    expect(result?.id).toBe('pool-1');
    expect(result?.poolUsd).toBe(150);
    expect(result?.poolVes).toBe(7500);
    expect(result?.status).toBe('active');
    expect(result?.lastResetReason).toBe('normal_perro_win');
    expect(result?.lastResetAt).toEqual(new Date('2026-06-12T20:00:00Z'));
  });

  it('calcula displayAmount con rate actual', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    const mockData = {
      id: 'pool-1',
      pool_usd: 100,
      pool_ves: 5000,
      status: 'active',
      last_reset_at: '2026-06-12T20:00:00Z',
      created_at: '2026-06-12T00:00:00Z',
    };

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: mockData, error: null }),
          }),
        }),
      }),
    } as never);

    const result = await repo.getPoolDisplayAmount(50);

    expect(result.usd).toBe(200);
    expect(result.ves).toBe(10000);
  });

  it('retorna usd=0 y ves=0 si no hay piscina activa', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { message: 'No rows' } }),
          }),
        }),
      }),
    } as never);

    const result = await repo.getPoolDisplayAmount(50);

    expect(result.usd).toBe(0);
    expect(result.ves).toBe(0);
  });

  it('suscribe a cambios en dogblete_pools y ejecuta callback', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    const callback = vi.fn();
    const mockOn = vi.fn().mockReturnValue({
      subscribe: vi.fn().mockReturnValue({}),
    });
    const mockChannel = {
      on: mockOn,
      subscribe: vi.fn().mockReturnValue({}),
    };
    vi.mocked(supabase.channel).mockReturnValue(mockChannel as never);

    repo.subscribeToPoolChanges(callback);

    expect(supabase.channel).toHaveBeenCalled();
    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({ event: '*', schema: 'public', table: 'dogblete_pools' }),
      expect.any(Function),
    );
  });
});
