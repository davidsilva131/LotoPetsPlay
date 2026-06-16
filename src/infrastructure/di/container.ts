import {
  UserStatsRepository,
  GameRoundRepository,
  SocialNetworkRepository,
} from '@/infrastructure/repositories';

import { SupabaseAuthRepository } from '@/infrastructure/repositories/SupabaseAuthRepository';
import { AuthSessionRepository } from '@/infrastructure/repositories/AuthSessionRepository';
import { BetRepository } from '@/infrastructure/repositories/BetRepository';
import { ExchangeRateRepository } from '@/infrastructure/repositories/ExchangeRateRepository';
import type { IAuthSessionRepository } from '@/domain/repositories/IAuthSessionRepository';

import {
  GetUserStatsUseCase,
  GetLatestGameRoundsUseCase,
  GetSocialNetworksUseCase,
  RequestPasswordResetUseCase,
  ResetPasswordUseCase,
} from '@/application/use-cases';

import { RegisterUserUseCase } from '@/application/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from '@/application/use-cases/LoginUserUseCase';
import { PlaceMultipleBetsUseCase } from '@/application/use-cases/PlaceMultipleBetsUseCase';
import { PlaceBetUseCase } from '@/application/use-cases/PlaceBetUseCase';

// Repositories
const userStatsRepository = new UserStatsRepository();
const gameRoundRepository = new GameRoundRepository();
const socialNetworkRepository = new SocialNetworkRepository();
const authRepository = new SupabaseAuthRepository();
const authSessionRepository: IAuthSessionRepository = new AuthSessionRepository();
const betRepository = new BetRepository();
const exchangeRateRepository = new ExchangeRateRepository();

// Use Cases
export const getUserStatsUseCase = new GetUserStatsUseCase(userStatsRepository);
export const getLatestGameRoundsUseCase = new GetLatestGameRoundsUseCase(gameRoundRepository);
export const getSocialNetworksUseCase = new GetSocialNetworksUseCase(socialNetworkRepository);
export const registerUserUseCase = new RegisterUserUseCase(authRepository);
export const loginUserUseCase = new LoginUserUseCase(authRepository);
export const requestPasswordResetUseCase = new RequestPasswordResetUseCase(authRepository);
export const resetPasswordUseCase = new ResetPasswordUseCase(authRepository);
export const placeMultipleBetsUseCase = new PlaceMultipleBetsUseCase(betRepository);
export const placeBetUseCase = new PlaceBetUseCase(betRepository);
export { exchangeRateRepository, authSessionRepository, authRepository, betRepository };
