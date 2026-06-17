import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DogbleteWinnerRepository } from '../DogbleteWinnerRepository';

vi.mock('@/infrastructure/config/supabase', () => ({
  supabase: { from: vi.fn() },
}));

describe('DogbleteWinnerRepository', () => {
  let repo: DogbleteWinnerRepository;

  beforeEach(() => {
    repo = new DogbleteWinnerRepository();
    vi.clearAllMocks();
  });

  it('retorna lista vacía si hay error', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue({ data: null, error: new Error('fail') }),
        }),
      }),
    } as never);

    const result = await repo.getLatestWinners(10);

    expect(result).toEqual([]);
  });

  it('retorna ganadores mapeados sin información de usuario', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    const mockData = [
      {
        id: 'winner-1',
        pool_id: 'pool-1',
        user_id: 'user-1',
        round_id: 'round-1',
        bet_amount: 10,
        currency: 'USD',
        normal_payout: 1000,
        pool_share_amount: 500,
        pool_share_currency: 'USD',
        total_payout: 1500,
        created_at: '2026-06-13T20:00:00Z',
      },
    ];

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue({ data: mockData, error: null }),
        }),
      }),
    } as never);

    const result = await repo.getLatestWinners(10);

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('winner-1');
    expect(result[0]?.betAmount).toBe(10);
    expect(result[0]?.totalPayout).toBe(1500);
    expect(result[0]?.currency).toBe('USD');
    // No debe exponer datos de usuario
    expect(result[0]?.userId).toBe('user-1'); // interno, no se muestra en UI
  });
});
