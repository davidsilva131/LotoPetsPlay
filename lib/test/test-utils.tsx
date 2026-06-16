'use client';

import { vi } from 'vitest';
import { render, type RenderOptions } from '@testing-library/react';
import { type ReactElement } from 'react';
import { useAuthStore } from '@/lib/store/auth-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import { type Currency } from '@/lib/utils/currency';

const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

interface InitialStoreState {
  user?: Partial<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    username: string;
    profileImage: string | null;
    balance: number;
    balance_ves: number;
    phoneNumber: string;
    documentType: string;
    documentNumber: string;
    createdAt: Date;
  }>;
  activeCurrency?: Currency;
  rate?: number | null;
}

function setStoreState(initial: InitialStoreState) {
  useAuthStore.setState({
    user: initial.user
      ? {
          id: initial.user.id ?? '1',
          email: initial.user.email ?? 'test@test.com',
          firstName: initial.user.firstName ?? 'Test',
          lastName: initial.user.lastName ?? 'User',
          username: initial.user.username ?? 'testuser',
          profileImage: initial.user.profileImage ?? undefined,
          balance: initial.user.balance ?? 1000,
          balance_ves: initial.user.balance_ves ?? 0,
          phoneNumber: initial.user.phoneNumber ?? '1234567890',
          documentType: initial.user.documentType ?? 'CC',
          documentNumber: initial.user.documentNumber ?? '12345678',
          createdAt: initial.user.createdAt ?? new Date(),
        }
      : null,
    activeCurrency: initial.activeCurrency ?? 'USD',
    isAuthenticated: !!initial.user,
    isLoading: false,
    setActiveCurrency: vi.fn(),
    logout: vi.fn(),
  });

  useExchangeRateStore.setState({
    rate: initial.rate ?? 50,
    isLoading: false,
  });
}

export { setStoreState, mockRouter };

type Viewport = 'mobile' | 'desktop';

function setViewport(size: Viewport) {
  const mock = window.matchMedia as ReturnType<typeof vi.fn>;
  mock.mockClear();
  mock.mockImplementation((query: string) => ({
    matches: size === 'desktop' && query.includes('640px'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

export { setViewport };

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  storeState?: InitialStoreState;
  viewport?: Viewport;
}

function customRender(ui: ReactElement, options?: CustomRenderOptions) {
  const { storeState = {}, viewport = 'mobile', ...renderOptions } = options ?? {};

  vi.clearAllMocks();
  setViewport(viewport);
  setStoreState(storeState);

  return {
    ...render(ui, renderOptions),
    mockRouter,
    setStoreState,
    setViewport,
  };
}

export { customRender as render };
export type { InitialStoreState };
