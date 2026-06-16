import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../route';

vi.mock('@/lib/utils/auth-middleware', () => ({
  authenticateRequest: vi.fn(),
}));

vi.mock('@/infrastructure/di/container', () => ({
  betRepository: { placeBet: vi.fn() },
}));

describe('POST /api/bets', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('llama betRepository.placeBet con datos validos', async () => {
    const { authenticateRequest } = await import('@/lib/utils/auth-middleware');
    const { betRepository } = await import('@/infrastructure/di/container');

    vi.mocked(authenticateRequest).mockResolvedValue({ userId: 'user-1' });
    vi.mocked(betRepository.placeBet).mockResolvedValue({
      success: true,
      betId: 'bet-1',
      newBalance: 90,
      potentialWin: 50,
      currency: 'USD',
    });

    const request = new Request('http://localhost/api/bets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roundId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        animalNumber: '01',
        animalName: 'Leon',
        betAmount: 10,
        currency: 'USD',
      }),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(betRepository.placeBet).toHaveBeenCalledWith({
      userId: 'user-1',
      roundId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
      animalNumber: '01',
      animalName: 'Leon',
      betAmount: 10,
      currency: 'USD',
    });
  });

  it('retorna 400 si esquema es invalido', async () => {
    const request = new Request('http://localhost/api/bets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('retorna 500 si el repo lanza error', async () => {
    const { authenticateRequest } = await import('@/lib/utils/auth-middleware');
    const { betRepository } = await import('@/infrastructure/di/container');

    vi.mocked(authenticateRequest).mockResolvedValue({ userId: 'user-1' });
    vi.mocked(betRepository.placeBet).mockRejectedValue(new Error('DB error'));

    const request = new Request('http://localhost/api/bets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roundId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        animalNumber: '01',
        animalName: 'Leon',
        betAmount: 10,
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(500);
  });
});
