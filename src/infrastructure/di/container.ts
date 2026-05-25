import {
  UserStatsRepository,
  WinnerRepository,
  SocialNetworkRepository,
} from '@/infrastructure/repositories';

import { AuthRepository } from '@/infrastructure/repositories/AuthRepository';

import {
  GetUserStatsUseCase,
  GetLatestWinnersUseCase,
  GetSocialNetworksUseCase,
  RequestPasswordResetUseCase,
  ResetPasswordUseCase,
} from '@/application/use-cases';

import { RegisterUserUseCase } from '@/application/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from '@/application/use-cases/LoginUserUseCase';

console.log('🏗️ Inicializando contenedor de dependencias...');

// Repositories
const userStatsRepository = new UserStatsRepository();
const winnerRepository = new WinnerRepository();
const socialNetworkRepository = new SocialNetworkRepository();
const authRepository = new AuthRepository();

console.log('✅ AuthRepository creado:', authRepository);

// Use Cases
export const getUserStatsUseCase = new GetUserStatsUseCase(userStatsRepository);
export const getLatestWinnersUseCase = new GetLatestWinnersUseCase(winnerRepository);
export const getSocialNetworksUseCase = new GetSocialNetworksUseCase(socialNetworkRepository);
export const registerUserUseCase = new RegisterUserUseCase(authRepository);
export const loginUserUseCase = new LoginUserUseCase(authRepository);
export const requestPasswordResetUseCase = new RequestPasswordResetUseCase(authRepository);
export const resetPasswordUseCase = new ResetPasswordUseCase(authRepository);

console.log('✅ registerUserUseCase creado:', registerUserUseCase);
console.log('✅ loginUserUseCase creado:', loginUserUseCase);
console.log('✅ requestPasswordResetUseCase creado:', requestPasswordResetUseCase);
console.log('✅ resetPasswordUseCase creado:', resetPasswordUseCase);
