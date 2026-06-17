'use client';

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/lib/test/test-utils';
import { useDogbletePositionStore } from '@/lib/store/dogblete-position-store';
import { DogbleteFab } from '../dogblete-fab';

vi.mock('@/lib/hooks/use-dogblete-pool', () => ({
  useDogbletePool: vi.fn().mockReturnValue({
    poolUsd: 100,
    poolVes: 5000,
    displayUsd: 200,
    displayVes: 10000,
    nextDogblete: null,
    lastResetAt: null,
    lastResetReason: null,
    isLoading: false,
    error: null,
  }),
}));

vi.mock('@/lib/hooks/use-pausable-interval', () => ({
  usePausableInterval: vi.fn(),
}));

const FAB_SIZE = 56;
const MARGIN = 16;

describe('DogbleteFab', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 600,
    });
    useDogbletePositionStore.setState({ x: 0, y: 0 });
  });

  afterEach(() => {
    useDogbletePositionStore.setState({ x: 0, y: 0 });
  });

  it('renderiza FAB circular con imagen', () => {
    render(<DogbleteFab />);

    const fab = screen.getByRole('button', { name: /Ver Dogblete/i });
    expect(fab).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Dogblete/i })).toBeInTheDocument();
  });

  it('posicion inicial es esquina inferior derecha', () => {
    render(<DogbleteFab />);

    const fab = screen.getByRole('button', { name: /Ver Dogblete/i });
    const expected = `${800 - FAB_SIZE - MARGIN}px`;
    expect(fab.style.left).toBe(expected);
    expect(fab.style.top).toBe(`${600 - FAB_SIZE - MARGIN}px`);
  });

  it('tap abre el Drawer', async () => {
    const user = userEvent.setup();
    render(<DogbleteFab />);

    const fab = screen.getByRole('button', { name: /Ver Dogblete/i });
    await user.click(fab);

    expect(screen.getByText('Dogblete')).toBeInTheDocument();
  });

  it('no contiene texto Jackpot', () => {
    render(<DogbleteFab />);

    expect(screen.queryByText(/jackpot/i)).not.toBeInTheDocument();
  });

  it('muestra monto real del pool en el FAB', () => {
    render(<DogbleteFab />);

    expect(screen.getByText('$200,00')).toBeInTheDocument();
  });

  it('no usa intervalo simulado para incrementar monto', async () => {
    const { usePausableInterval } = await import('@/lib/hooks/use-pausable-interval');
    render(<DogbleteFab />);

    const calls = vi.mocked(usePausableInterval).mock.calls;
    const hasRandomIncrement = calls.some(
      ([callback]) =>
        callback.toString().includes('Math.random') || callback.toString().includes('random'),
    );
    expect(hasRandomIncrement).toBe(false);
  });

  it('arrastre cierra el Drawer si esta abierto', async () => {
    const user = userEvent.setup();
    render(<DogbleteFab />);

    const fab = screen.getByRole('button', { name: /Ver Dogblete/i });

    await user.click(fab);
    expect(screen.getByText('Dogblete')).toBeInTheDocument();

    fireEvent.pointerDown(fab, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(fab, { clientX: 120, clientY: 120 });
    fireEvent.pointerUp(fab, { clientX: 120, clientY: 120 });

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveAttribute('data-state', 'closed');
    });
  });
});
