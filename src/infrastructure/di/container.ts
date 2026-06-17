import { UserStatsRepository, GameRoundRepository } from '@/infrastructure/repositories';

import { SupabaseAuthRepository } from '@/infrastructure/repositories/SupabaseAuthRepository';
import { AuthSessionRepository } from '@/infrastructure/repositories/AuthSessionRepository';
import { BetRepository } from '@/infrastructure/repositories/BetRepository';
import { ExchangeRateRepository } from '@/infrastructure/repositories/ExchangeRateRepository';
import { DogbletePoolRepository } from '@/infrastructure/repositories/DogbletePoolRepository';
import { DogbleteWinnerRepository } from '@/infrastructure/repositories/DogbleteWinnerRepository';
import type { IAuthSessionRepository } from '@/domain/repositories/IAuthSessionRepository';
import { SupabasePresenceAdapter } from '@/infrastructure/repositories/SupabasePresenceAdapter';
import { SupabaseBalanceQueryAdapter } from '@/infrastructure/repositories/SupabaseBalanceQueryAdapter';
import { SupabaseBalanceSubscriptionAdapter } from '@/infrastructure/repositories/SupabaseBalanceSubscriptionAdapter';
import { SupabaseGameRoundSubscriptionAdapter } from '@/infrastructure/repositories/SupabaseGameRoundSubscriptionAdapter';
import { SupabaseGameRoundQueryAdapter } from '@/infrastructure/repositories/SupabaseGameRoundQueryAdapter';
import { SupabaseRoundFinisherAdapter } from '@/infrastructure/repositories/SupabaseRoundFinisherAdapter';
import { SupabaseAuthSessionQueryAdapter } from '@/infrastructure/repositories/SupabaseAuthSessionQueryAdapter';
import { SupabaseBetSubscriptionAdapter } from '@/infrastructure/repositories/SupabaseBetSubscriptionAdapter';

import { RequestPasswordResetUseCase, ResetPasswordUseCase } from '@/application/use-cases';

import { RegisterUserUseCase } from '@/application/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from '@/application/use-cases/LoginUserUseCase';
import { PlaceMultipleBetsUseCase } from '@/application/use-cases/PlaceMultipleBetsUseCase';
import { PlaceBetUseCase } from '@/application/use-cases/PlaceBetUseCase';
import { GetDogbletePoolUseCase } from '@/application/use-cases/GetDogbletePoolUseCase';
import { GetDogbleteWinnersUseCase } from '@/application/use-cases/GetDogbleteWinnersUseCase';

// Repositories
const userStatsRepository = new UserStatsRepository();
const gameRoundRepository = new GameRoundRepository();
const authRepository = new SupabaseAuthRepository();
const authSessionRepository: IAuthSessionRepository = new AuthSessionRepository();
const betRepository = new BetRepository();
const exchangeRateRepository = new ExchangeRateRepository();
const dogbletePoolRepository = new DogbletePoolRepository();
const dogbleteWinnerRepository = new DogbleteWinnerRepository();

// Adapters
const supabasePresencePort = new SupabasePresenceAdapter();
const supabaseBalanceQueryPort = new SupabaseBalanceQueryAdapter();
const supabaseBalanceSubscriptionPort = new SupabaseBalanceSubscriptionAdapter();
const supabaseGameRoundSubscriptionPort = new SupabaseGameRoundSubscriptionAdapter();
const supabaseGameRoundQueryPort = new SupabaseGameRoundQueryAdapter();
const supabaseRoundFinisherPort = new SupabaseRoundFinisherAdapter();
const supabaseAuthSessionQueryPort = new SupabaseAuthSessionQueryAdapter();
const supabaseBetSubscriptionPort = new SupabaseBetSubscriptionAdapter();

// Use Cases
export const registerUserUseCase = new RegisterUserUseCase(authRepository);
export const loginUserUseCase = new LoginUserUseCase(authRepository);
export const requestPasswordResetUseCase = new RequestPasswordResetUseCase(authRepository);
export const resetPasswordUseCase = new ResetPasswordUseCase(authRepository);
export const placeMultipleBetsUseCase = new PlaceMultipleBetsUseCase(betRepository);
export const placeBetUseCase = new PlaceBetUseCase(betRepository);
export const getDogbletePoolUseCase = new GetDogbletePoolUseCase(
  dogbletePoolRepository,
  exchangeRateRepository,
);
export const getDogbleteWinnersUseCase = new GetDogbleteWinnersUseCase(dogbleteWinnerRepository);
export {
  exchangeRateRepository,
  authSessionRepository,
  authRepository,
  betRepository,
  gameRoundRepository,
  userStatsRepository,
  dogbletePoolRepository,
  dogbleteWinnerRepository,
  supabasePresencePort,
  supabaseBalanceQueryPort,
  supabaseBalanceSubscriptionPort,
  supabaseGameRoundSubscriptionPort,
  supabaseGameRoundQueryPort,
  supabaseRoundFinisherPort,
  supabaseAuthSessionQueryPort,
  supabaseBetSubscriptionPort,
};
