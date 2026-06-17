import type { AuthSession, AuthSessionUserMetadata } from '@/domain/entities/AuthSession';
import type { User } from '@/domain/entities/User';
import type { Bet } from '@/domain/entities/Bet';
import type { GameRound } from '@/domain/entities/GameRound';
import type { Animal } from '@/domain/entities/Animal';
import type { UserStats } from '@/domain/entities/UserStats';
import type { SocialNetwork } from '@/domain/entities/SocialNetwork';
import type { ExchangeRate } from '@/domain/entities/ExchangeRate';
import type { GameSettings } from '@/domain/entities/BetSettings';
import type {
  PlaceBetInputDTO,
  PlaceBetOutputDTO,
  MultipleBetItemDTO,
  PlaceMultipleBetsInputDTO,
} from '@/src/application/dto/betting/bet-requests.dto';
import type { BetHistoryItemDTO } from '@/src/application/dto/betting/bet-history.dto';
import type { PaginatedResultDTO } from '@/src/application/dto/betting/pagination.dto';
import type { LoginCredentialsDTO } from '@/src/application/dto/auth/login-credentials.dto';
import type { RegisterDataDTO } from '@/src/application/dto/auth/register-data.dto';

export function makeSession(overrides?: Partial<AuthSession>): AuthSession {
  return {
    userId: 'user-1',
    email: 'test@example.com',
    accessToken: 'access-token-123',
    expiresAt: Date.now() + 3600000,
    createdAt: new Date().toISOString(),
    userMetadata: { first_name: 'Test', last_name: 'User' },
    ...overrides,
  };
}

export function makeUser(overrides?: Partial<User>): User {
  return {
    id: 'user-1',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    phoneNumber: '3001234567',
    documentType: 'CC',
    documentNumber: '1234567890',
    createdAt: new Date(),
    ...overrides,
  };
}

export function makeAnimal(overrides?: Partial<Animal>): Animal {
  return {
    number: '01',
    name: 'León',
    icon: '🦁',
    image: '/animals/lion.png',
    ...overrides,
  };
}

export function makeBet(overrides?: Partial<Bet>): Bet {
  return {
    id: 'bet-1',
    roundId: 'round-1',
    userId: 'user-1',
    animalNumber: '01',
    animalName: 'León',
    betAmount: 10,
    potentialWin: 50,
    isWinner: false,
    payoutAmount: 0,
    currency: 'USD',
    createdAt: new Date(),
    ...overrides,
  };
}

export function makeGameRound(overrides?: Partial<GameRound>): GameRound {
  return {
    id: 'round-1',
    roundNumber: 1,
    winningNumber: '01',
    winningAnimal: 'León',
    animal: makeAnimal(),
    createdAt: new Date(),
    ...overrides,
  };
}

export function makeUserStats(overrides?: Partial<UserStats>): UserStats {
  return {
    onlineUsers: 42,
    totalUsers: 1500,
    lastUpdated: new Date(),
    ...overrides,
  };
}

export function makeSocialNetwork(overrides?: Partial<SocialNetwork>): SocialNetwork {
  return {
    name: 'Instagram',
    icon: 'instagram',
    url: 'https://instagram.com/lotopetsplay',
    ariaLabel: 'Síguenos en Instagram',
    ...overrides,
  };
}

export function makeExchangeRate(overrides?: Partial<ExchangeRate>): ExchangeRate {
  return {
    id: 'rate-1',
    source: 'BCV',
    rateUsdToVes: 36.5,
    fetchedAt: new Date(),
    createdAt: new Date(),
    ...overrides,
  };
}

export function makeGameSettings(overrides?: Partial<GameSettings>): GameSettings {
  return {
    minBetAmount: 1,
    maxBetAmount: 100,
    maxTotalBetPerRound: 500,
    winMultiplier: 5,
    dogbletteMultiplier: 10,
    approximationMultiplier: 3,
    dogNumber: 13,
    dogbleteDay: 6,
    dogbleteHour: 20,
    ...overrides,
  };
}

export function makePlaceBetRequest(overrides?: Partial<PlaceBetInputDTO>): PlaceBetInputDTO {
  return {
    userId: 'user-1',
    roundId: 'round-1',
    animalNumber: '01',
    animalName: 'León',
    betAmount: 10,
    currency: 'USD',
    ...overrides,
  };
}

export function makePlaceBetResponse(overrides?: Partial<PlaceBetOutputDTO>): PlaceBetOutputDTO {
  return {
    success: true,
    betId: 'bet-1',
    newBalance: 90,
    potentialWin: 50,
    currency: 'USD',
    ...overrides,
  };
}

export function makeMultipleBetItem(overrides?: Partial<MultipleBetItemDTO>): MultipleBetItemDTO {
  return {
    animalNumber: '01',
    animalName: 'León',
    betAmount: 10,
    ...overrides,
  };
}

export function makePlaceMultipleBetsRequest(
  overrides?: Partial<PlaceMultipleBetsInputDTO>,
): PlaceMultipleBetsInputDTO {
  return {
    userId: 'user-1',
    roundId: 'round-1',
    bets: [makeMultipleBetItem()],
    currency: 'USD',
    ...overrides,
  };
}

export function makeBetHistoryItem(overrides?: Partial<BetHistoryItemDTO>): BetHistoryItemDTO {
  return {
    id: 'bet-1',
    roundId: 'round-1',
    roundNumber: 1,
    animalNumber: '01',
    animalName: 'León',
    betAmount: 10,
    potentialWin: 50,
    isWinner: false,
    payoutAmount: 0,
    currency: 'USD',
    winningAnimal: 'Tigre',
    roundStatus: 'completed',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export function makePaginatedResponse<T>(
  items: T[],
  overrides?: Partial<PaginatedResultDTO<T>>,
): PaginatedResultDTO<T> {
  return {
    data: items,
    total: items.length,
    page: 1,
    limit: 10,
    totalPages: 1,
    ...overrides,
  };
}

export function makeLoginCredentials(
  overrides?: Partial<LoginCredentialsDTO>,
): LoginCredentialsDTO {
  return {
    emailOrUsername: 'test@example.com',
    password: 'password123',
    ...overrides,
  };
}

export function makeRegisterData(overrides?: Partial<RegisterDataDTO>): RegisterDataDTO {
  return {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    phoneNumber: '3001234567',
    documentType: 'CC' as never,
    documentNumber: '1234567890',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    isAdult: true,
    ...overrides,
  };
}
