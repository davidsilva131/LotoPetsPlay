import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { LoginCredentials } from '@/domain/entities/LoginCredentials';
import { AuthSession } from '@/domain/entities/AuthSession';
import { AuthError } from '@/domain/errors/AuthError';

export class LoginUserUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(credentials: LoginCredentials): Promise<AuthSession> {
    const session = await this.authRepository.signInWithPassword(credentials);

    if (!session.email) {
      throw new AuthError(
        'EMAIL_NOT_CONFIRMED',
        'Tu email no ha sido confirmado. Revisa tu bandeja de entrada.',
      );
    }

    return session;
  }
}
