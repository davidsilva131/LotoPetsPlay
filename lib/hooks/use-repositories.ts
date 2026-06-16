'use client';

import { authRepository, betRepository } from '@/src/infrastructure/di/container';
import type { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import type { IBetRepository } from '@/domain/repositories/IBetRepository';

function useContainer() {
  return { authRepository, betRepository };
}

export function useUserRepository(): IAuthRepository {
  return useContainer().authRepository;
}

export function useBetRepository(): IBetRepository {
  return useContainer().betRepository;
}
