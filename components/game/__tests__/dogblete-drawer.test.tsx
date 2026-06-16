'use client';

import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '@/lib/test/test-utils';
import { DogbleteDrawer } from '../dogblete-drawer';

describe('DogbleteDrawer', () => {
  it('renderiza titulo Dogblete con logo', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} displayAmount={150000} />);

    expect(screen.getByText('Dogblete')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Dogblete/i })).toBeInTheDocument();
  });

  it('muestra monto USD formateado', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} displayAmount={150000} />);

    expect(screen.getByText('$150.000,00')).toBeInTheDocument();
  });

  it('muestra equivalente VES cuando hay tasa', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} displayAmount={150000} />, {
      storeState: { rate: 36.25 },
    });

    expect(screen.getByText(/Bs\./)).toBeInTheDocument();
  });

  it('muestra indicador en vivo', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} displayAmount={150000} />);

    expect(screen.getByText('¡En vivo ahora!')).toBeInTheDocument();
  });

  it('no contiene texto Jackpot', () => {
    render(<DogbleteDrawer open={true} onOpenChange={vi.fn()} displayAmount={150000} />);

    expect(screen.queryByText(/jackpot/i)).not.toBeInTheDocument();
  });
});
