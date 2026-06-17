'use client';

import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '@/lib/test/test-utils';
import { BettingBoard } from '../betting-board';
import type { GameSettings } from '@/src/domain/entities/BetSettings';

const mockGameSettings: GameSettings = {
  minBetAmount: 1,
  maxBetAmount: 500,
  maxTotalBetPerRound: 1000,
  winMultiplier: 50,
  dogbletteMultiplier: 100,
  approximationMultiplier: 5,
  dogNumber: 27,
  dogbleteDay: 6,
  dogbleteHour: 20,
};

function renderBettingBoard(props: Partial<React.ComponentProps<typeof BettingBoard>> = {}) {
  return render(
    <BettingBoard
      userBalance={1000}
      userBalanceVes={50000}
      activeCurrency="USD"
      exchangeRate={50}
      roundStatus="active"
      roundId="round-1"
      gameSettings={mockGameSettings}
      isDogbleteRound={false}
      userBets={[]}
      totalBetInRound={0}
      isLoading={false}
      onPlaceBet={vi.fn()}
      onRefreshBets={vi.fn()}
      {...props}
    />,
  );
}

describe('BettingBoard', () => {
  it('muestra indicador de ronda Dogblete cuando isDogbleteRound es true', () => {
    renderBettingBoard({ isDogbleteRound: true });

    expect(screen.getByText(/RONDA DOGBLETE/i)).toBeInTheDocument();
  });

  it('no muestra indicador de ronda Dogblete por defecto', () => {
    renderBettingBoard();

    expect(screen.queryByText(/RONDA DOGBLETE/i)).not.toBeInTheDocument();
  });
});
