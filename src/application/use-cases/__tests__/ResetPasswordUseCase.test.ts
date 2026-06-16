import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ResetPasswordUseCase } from '../ResetPasswordUseCase';
import { IAuthRepository } from '@/domain/repositories/IAuthRepository';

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

describe('ResetPasswordUseCase', () => {
  let authRepo: IAuthRepository;
  let useCase: ResetPasswordUseCase;

  beforeEach(() => {
    authRepo = createMockAuthRepository();
    useCase = new ResetPasswordUseCase(authRepo);
  });

  it('reset exitoso → retorna { success: true }', async () => {
    vi.mocked(authRepo.updatePassword).mockResolvedValue(undefined);

    const result = await useCase.execute({
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });

    expect(result).toEqual({ success: true });
    expect(authRepo.updatePassword).toHaveBeenCalledWith('NewPassword123!');
  });

  it('passwords no coinciden (Zod) → retorna { success: false, error }', async () => {
    const result = await useCase.execute({
      password: 'SecureP@ss1',
      confirmPassword: 'DifferentP@ss1',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Las contraseñas no coinciden');
    expect(authRepo.updatePassword).not.toHaveBeenCalled();
  });

  it('password vacía (Zod) → retorna { success: false, error con mensaje específico }', async () => {
    const result = await useCase.execute({
      password: '',
      confirmPassword: '',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('La contraseña debe tener al menos 8 caracteres');
  });

  it('error del repo → retorna { success: false, error }', async () => {
    vi.mocked(authRepo.updatePassword).mockRejectedValue(new Error('Token expired'));

    const result = await useCase.execute({
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });

    expect(result).toEqual({
      success: false,
      error: 'Token expired',
    });
  });

  it('error no-Error del repo → retorna error genérico', async () => {
    vi.mocked(authRepo.updatePassword).mockRejectedValue(null);

    const result = await useCase.execute({
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });

    expect(result).toEqual({
      success: false,
      error: 'Error al actualizar contraseña',
    });
  });
});
