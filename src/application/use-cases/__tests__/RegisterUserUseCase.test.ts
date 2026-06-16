import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterUserUseCase } from '../RegisterUserUseCase';
import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { DocumentType } from '@/domain/entities/RegisterData';
import type { RegisterDataDTO } from '@/src/application/dto/auth/register-data.dto';
import type { AuthSession } from '@/domain/entities/AuthSession';

function createMockAuthRepository(): IAuthRepository {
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

const mockSession: AuthSession = {
  userId: 'user-1',
  email: 'test@example.com',
  accessToken: 'access-token-123',
  expiresAt: Date.now() + 3600000,
  createdAt: new Date().toISOString(),
  userMetadata: {},
};

const validRegisterData: RegisterDataDTO = {
  firstName: 'Test',
  lastName: 'User',
  email: 'test@example.com',
  phoneNumber: '3001234567',
  documentType: DocumentType.CC,
  documentNumber: '1234567890',
  password: 'Password123!',
  confirmPassword: 'Password123!',
  isAdult: true,
};

describe('RegisterUserUseCase', () => {
  let authRepo: IAuthRepository;
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    authRepo = createMockAuthRepository();
    useCase = new RegisterUserUseCase(authRepo);
  });

  it('registro exitoso → retorna { success: true, session }', async () => {
    vi.mocked(authRepo.signUp).mockResolvedValue(mockSession);

    const result = await useCase.execute(validRegisterData);

    expect(result).toEqual({ success: true, session: mockSession });
    expect(authRepo.signUp).toHaveBeenCalledWith(validRegisterData);
  });

  it('contraseñas no coinciden → retorna { success: false, error }', async () => {
    const dataWithMismatch = { ...validRegisterData, confirmPassword: 'Different123!' };

    const result = await useCase.execute(dataWithMismatch);

    expect(result).toEqual({
      success: false,
      error: 'Las contraseñas no coinciden',
      errorType: 'UNKNOWN',
    });
    expect(authRepo.signUp).not.toHaveBeenCalled();
  });

  it('error del repo → retorna { success: false, error }', async () => {
    vi.mocked(authRepo.signUp).mockRejectedValue(new Error('Email ya registrado'));

    const result = await useCase.execute(validRegisterData);

    expect(result).toEqual({
      success: false,
      error: 'Email ya registrado',
    });
  });

  it('error con errorType del repo → propaga el tipo', async () => {
    const authError = new (await import('@/domain/errors/AuthError')).AuthError(
      'DOCUMENT_NUMBER_ALREADY_EXISTS',
      'El número de documento ya está registrado.',
    );
    vi.mocked(authRepo.signUp).mockRejectedValue(authError);

    const result = await useCase.execute(validRegisterData);

    expect(result.errorType).toBe('DOCUMENT_NUMBER_ALREADY_EXISTS');
    expect(result.error).toBe('El número de documento ya está registrado.');
  });

  it('error no-Error del repo → retorna error genérico', async () => {
    vi.mocked(authRepo.signUp).mockRejectedValue('string error');

    const result = await useCase.execute(validRegisterData);

    expect(result).toEqual({
      success: false,
      error: 'Error al registrar usuario',
    });
  });
});
