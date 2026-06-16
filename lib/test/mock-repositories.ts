import { vi } from 'vitest';
import type { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import type { IBetRepository } from '@/domain/repositories/IBetRepository';
import type { IGameRoundRepository } from '@/domain/repositories/IGameRoundRepository';
import type { IUserStatsRepository } from '@/domain/repositories/IUserStatsRepository';
import type { ISocialNetworkRepository } from '@/domain/repositories/ISocialNetworkRepository';
import type { IExchangeRateRepository } from '@/domain/repositories/IExchangeRateRepository';
import type { IAuthSessionRepository } from '@/domain/repositories/IAuthSessionRepository';

export function createMockAuthRepository(): IAuthRepository {
  return {
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    refreshSession: vi.fn(),
    getCurrentSession: vi.fn(),
    getProfile: vi.fn(),
  };
}

export function createMockBetRepository(): IBetRepository {
  return {
    placeBet: vi.fn(),
    placeMultipleBets: vi.fn(),
    getUserBetsForRound: vi.fn(),
    getGameSettings: vi.fn(),
    getUserBetHistory: vi.fn(),
  };
}

export function createMockGameRoundRepository(): IGameRoundRepository {
  return {
    getLatestWinners: vi.fn(),
  };
}

export function createMockUserStatsRepository(): IUserStatsRepository {
  return {
    getUserStats: vi.fn(),
  };
}

export function createMockSocialNetworkRepository(): ISocialNetworkRepository {
  return {
    getSocialNetworks: vi.fn(),
  };
}

export function createMockExchangeRateRepository(): IExchangeRateRepository {
  return {
    getLatestRate: vi.fn(),
    getRateHistory: vi.fn(),
    saveRate: vi.fn(),
  };
}

export function createMockAuthSessionRepository(): IAuthSessionRepository {
  return {
    getCurrentSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    refreshToken: vi.fn(),
    signOut: vi.fn(),
  };
}
