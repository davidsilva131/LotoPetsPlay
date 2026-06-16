import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserStatsRepository } from '../UserStatsRepository';

vi.mock('@/infrastructure/config/supabase', () => ({
  supabase: { from: vi.fn() },
}));

describe('UserStatsRepository', () => {
  let repo: UserStatsRepository;

  beforeEach(() => {
    repo = new UserStatsRepository();
    vi.clearAllMocks();
  });

  it('retorna totalUsers desde profiles', async () => {
    const mockSelect = vi.fn().mockResolvedValue({ data: [{ id: '1' }, { id: '2' }], error: null });
    vi.mocked((await import('@/infrastructure/config/supabase')).supabase.from).mockReturnValue({
      select: mockSelect,
    } as never);

    const result = await repo.getUserStats();

    expect(result.totalUsers).toBe(2);
    expect(result.onlineUsers).toBe(0);
  });

  it('retorna 0 en caso de error', async () => {
    const mockSelect = vi.fn().mockResolvedValue({ data: null, error: new Error('fail') });
    vi.mocked((await import('@/infrastructure/config/supabase')).supabase.from).mockReturnValue({
      select: mockSelect,
    } as never);

    const result = await repo.getUserStats();

    expect(result.totalUsers).toBe(0);
    expect(result.onlineUsers).toBe(0);
  });
});
