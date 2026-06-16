import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RequestPasswordResetUseCase } from '../RequestPasswordResetUseCase';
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

describe('RequestPasswordResetUseCase', () => {
  let authRepo: IAuthRepository;
  let useCase: RequestPasswordResetUseCase;

  beforeEach(() => {
    authRepo = createMockAuthRepository();
    useCase = new RequestPasswordResetUseCase(authRepo);
  });

  it('solicitud exitosa → retorna { success: true }', async () => {
    vi.mocked(authRepo.resetPassword).mockResolvedValue(undefined);

    const result = await useCase.execute({ email: 'test@example.com' });

    expect(result).toEqual({ success: true });
    expect(authRepo.resetPassword).toHaveBeenCalledWith('test@example.com');
  });

  it('email inválido (Zod) → retorna { success: false, error con mensaje específico }', async () => {
    const result = await useCase.execute({ email: 'not-an-email' });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Formato de email inválido');
    expect(authRepo.resetPassword).not.toHaveBeenCalled();
  });

  it('email vacío (Zod) → retorna { success: false, error con mensaje específico }', async () => {
    const result = await useCase.execute({ email: '' });

    expect(result.success).toBe(false);
    expect(result.error).toBe('El email es requerido');
  });

  it('error del repo → retorna { success: false, error }', async () => {
    vi.mocked(authRepo.resetPassword).mockRejectedValue(new Error('Service unavailable'));

    const result = await useCase.execute({ email: 'test@example.com' });

    expect(result).toEqual({
      success: false,
      error: 'Service unavailable',
    });
  });

  it('error no-Error del repo → retorna error genérico', async () => {
    vi.mocked(authRepo.resetPassword).mockRejectedValue(42);

    const result = await useCase.execute({ email: 'test@example.com' });

    expect(result).toEqual({
      success: false,
      error: 'Error al solicitar reset de contraseña',
    });
  });
});
