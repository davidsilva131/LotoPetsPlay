import { describe, it, expect } from 'vitest';
import { InMemoryGameRoundQueryAdapter } from '../InMemoryGameRoundQueryAdapter';

describe('InMemoryGameRoundQueryAdapter', () => {
  it('retorna rounds predefinidos', async () => {
    const adapter = new InMemoryGameRoundQueryAdapter();
    const rounds = await adapter.getLatestRounds(4);
    expect(rounds.length).toBeGreaterThan(0);
  });

  it('respeta el limit', async () => {
    const adapter = new InMemoryGameRoundQueryAdapter();
    const rounds = await adapter.getLatestRounds(2);
    expect(rounds.length).toBeLessThanOrEqual(2);
  });

  it('getRoundByNumber retorna round existente', async () => {
    const adapter = new InMemoryGameRoundQueryAdapter();
    const round = await adapter.getRoundByNumber(1);
    expect(round).not.toBeNull();
    expect(round?.round_number).toBe(1);
  });

  it('getRoundByNumber retorna null si no existe', async () => {
    const adapter = new InMemoryGameRoundQueryAdapter();
    const round = await adapter.getRoundByNumber(999);
    expect(round).toBeNull();
  });
});
