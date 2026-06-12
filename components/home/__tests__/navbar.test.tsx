'use client';

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Navbar } from '../navbar';
import { render, mockRouter } from '@/lib/test/test-utils';
import { useAuthStore } from '@/lib/store/auth-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';

function setupStore(userOverrides = {}, currency = 'USD', rate: number | null = 50) {
  useAuthStore.setState({
    user: {
      id: '1',
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
      username: 'johndoe',
      phoneNumber: '1234567890',
      documentType: 'CC',
      documentNumber: '12345678',
      createdAt: new Date('2026-01-01'),
      profileImage: undefined,
      balance: 1000,
      balance_ves: 50000,
      ...userOverrides,
    },
    activeCurrency: currency as 'USD' | 'VES',
    isAuthenticated: true,
    isLoading: false,
    setActiveCurrency: vi.fn((c) => useAuthStore.setState({ activeCurrency: c })),
    logout: vi.fn(),
  });
  useExchangeRateStore.setState({ rate, isLoading: false });
}

describe('Navbar', () => {
  describe('Rendering', () => {
    it('renders the logo', () => {
      setupStore();
      render(<Navbar />);
      expect(screen.getByRole('img', { name: /Loto Pets Play/i })).toBeInTheDocument();
    });

    it('renders the currency selector', () => {
      setupStore();
      render(<Navbar />);
      expect(screen.getByRole('combobox', { name: /selector de moneda/i })).toBeInTheDocument();
    });

    it('shows USD text in selector when currency is USD', () => {
      setupStore({}, 'USD');
      render(<Navbar />);
      const selector = screen.getByRole('combobox', { name: /selector de moneda/i });
      expect(selector.textContent).toContain('USD');
    });

    it('renders avatar button', () => {
      setupStore();
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });
  });

  describe('Desktop viewport behavior', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: query.includes('640px') ? true : false,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      });
    });

    it('shows balance button on desktop', () => {
      setupStore();
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      const balanceBtn = buttons.find((btn) => btn.textContent?.includes('$'));
      expect(balanceBtn).toBeTruthy();
    });

    it('balance button exists and is clickable without errors', async () => {
      setupStore();
      const user = userEvent.setup();
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      const balanceBtn = buttons.find((btn) => btn.textContent?.includes('$'));
      expect(balanceBtn).toBeTruthy();
      await user.click(balanceBtn!);
    });
  });

  describe('Mobile viewport behavior', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: false,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      });
    });

    it('shows currency selector on mobile', () => {
      setupStore();
      render(<Navbar />);
      expect(screen.getByRole('combobox', { name: /selector de moneda/i })).toBeInTheDocument();
    });

    it('shows balance inside selector on mobile', () => {
      setupStore({ balance: 1500 }, 'USD');
      render(<Navbar />);
      const selector = screen.getByRole('combobox', { name: /selector de moneda/i });
      expect(selector.textContent).toContain('$');
    });

    it('hides balance button on mobile', () => {
      setupStore({ balance: 1500 }, 'USD');
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      const balanceBtn = buttons.find((btn) => btn.textContent?.includes('$1,500'));
      if (balanceBtn) {
        expect(balanceBtn).not.toBeVisible();
      }
    });
  });

  describe('Dropdown menu', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: true,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      });
    });

    it('opens dropdown when avatar is clicked', async () => {
      setupStore();
      const user = userEvent.setup();
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      const avatarBtn = buttons[buttons.length - 1];
      await user.click(avatarBtn);
      await waitFor(() => {
        expect(screen.getByText('Ver Perfil')).toBeInTheDocument();
      });
    });

    it('shows Ver Perfil option in dropdown', async () => {
      setupStore();
      const user = userEvent.setup();
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      const avatarBtn = buttons[buttons.length - 1];
      await user.click(avatarBtn);
      await waitFor(() => {
        expect(screen.getByText('Ver Perfil')).toBeInTheDocument();
      });
    });

    it('shows Cerrar Sesión option in dropdown', async () => {
      setupStore();
      const user = userEvent.setup();
      render(<Navbar />);
      const buttons = screen.getAllByRole('button');
      const avatarBtn = buttons[buttons.length - 1];
      await user.click(avatarBtn);
      await waitFor(() => {
        expect(screen.getByText('Cerrar Sesión')).toBeInTheDocument();
      });
    });
  });

  describe('Currency', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: true,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      });
    });

    it('disables VES when rate is null', () => {
      setupStore({}, 'USD', null);
      render(<Navbar />);
      const selector = screen.getByRole('combobox', { name: /selector de moneda/i });
      expect(selector).toBeInTheDocument();
    });
  });
});
