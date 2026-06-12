import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginUserUseCase } from '../LoginUserUseCase';
import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { AuthError } from '@/domain/errors/AuthError';
import type { AuthSession } from '@/domain/entities/AuthSession';
import type { LoginCredentialsDTO } from '@/src/application/dto/auth/login-credentials.dto';

function createMockAuthRepository(): IAuthRepository {
  return {
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    refreshSession: vi.fn(),
    getCurrentSession: vi.fn(),
  };
}

const validCredentials: LoginCredentialsDTO = {
  emailOrUsername: 'test@example.com',
  password: 'password123',
};

const mockSession: AuthSession = {
  userId: 'user-1',
  email: 'test@example.com',
  accessToken: 'access-token-123',
  expiresAt: Date.now() + 3600000,
  createdAt: new Date().toISOString(),
  userMetadata: { first_name: 'Test', last_name: 'User' },
};

describe('LoginUserUseCase', () => {
  let authRepo: IAuthRepository;
  let useCase: LoginUserUseCase;

  beforeEach(() => {
    authRepo = createMockAuthRepository();
    useCase = new LoginUserUseCase(authRepo);
  });

  it('login exitoso con session que tiene email → retorna session', async () => {
    vi.mocked(authRepo.signInWithPassword).mockResolvedValue(mockSession);

    const result = await useCase.execute(validCredentials);

    expect(result).toEqual(mockSession);
    expect(authRepo.signInWithPassword).toHaveBeenCalledWith(validCredentials);
  });

  it('login con session sin email → lanza AuthError con EMAIL_NOT_CONFIRMED', async () => {
    const sessionWithoutEmail: AuthSession = { ...mockSession, email: '' };
    vi.mocked(authRepo.signInWithPassword).mockResolvedValue(sessionWithoutEmail);

    await expect(useCase.execute(validCredentials)).rejects.toMatchObject({
      name: 'AuthError',
      type: 'EMAIL_NOT_CONFIRMED',
    });
  });

  it('login con error del repo → lanza el error', async () => {
    const repoError = new Error('Connection failed');
    vi.mocked(authRepo.signInWithPassword).mockRejectedValue(repoError);

    await expect(useCase.execute(validCredentials)).rejects.toThrow('Connection failed');
  });
});
