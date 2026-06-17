'use client';

import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '@/lib/test/test-utils';
import { DogbleteDrawer } from '../dogblete-drawer';

vi.mock('@/lib/hooks/use-dogblete-pool', () => ({
  useDogbletePool: vi.fn().mockReturnValue({
    poolUsd: 100,
    poolVes: 5000,
    displayUsd: 200,
    displayVes: 10000,
    nextDogblete: new Date('2026-06-14T20:00:00Z'),
    lastResetAt: null,
    lastResetReason: null,
    isLoading: false,
    error: null,
  }),
}));

vi.mock('@/lib/hooks/use-dogblete-winners', () => ({
  useDogbleteWinners: vi.fn().mockReturnValue({
    winners: [
      {
        id: 'winner-1',
        poolId: 'pool-1',
        userId: 'user-1',
        roundId: 'round-1',
        betAmount: 10,
        currency: 'USD',
        normalPayout: 1000,
        poolShareAmount: 500,
        poolShareCurrency: 'USD',
        totalPayout: 1500,
        createdAt: new Date('2026-06-13T20:00:00Z'),
      },
    ],
    isLoading: false,
  }),
}));

describe('DogbleteDrawer', () => {
  it('renderiza titulo Dogblete con logo', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByText('Dogblete')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Dogblete/i })).toBeInTheDocument();
  });

  it('muestra monto USD formateado', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByText('$200,00')).toBeInTheDocument();
  });

  it('muestra equivalente VES cuando hay tasa', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByText(/Bs\.\s*10\.000,00/)).toBeInTheDocument();
  });

  it('muestra próximo Dogblete', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByText('Próximo Dogblete')).toBeInTheDocument();
    expect(
      screen.getByText(/domingo|lunes|martes|miércoles|jueves|viernes|sábado/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/\d{1,2}:\d{2}/)).toBeInTheDocument();
  });

  it('muestra ultimo ganador sin nombre de usuario', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByText(/Ganado: \$1\.500,00/i)).toBeInTheDocument();
    expect(screen.queryByText(/user-1/i)).not.toBeInTheDocument();
  });

  it('no contiene texto Jackpot', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} />);

    expect(screen.queryByText(/jackpot/i)).not.toBeInTheDocument();
  });
});
