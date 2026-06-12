import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import type { LoginCredentialsDTO } from '@/application/dto/auth/login-credentials.dto';
import { AuthSession } from '@/domain/entities/AuthSession';
import { AuthError } from '@/domain/errors/AuthError';

export class LoginUserUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(credentials: LoginCredentialsDTO): Promise<AuthSession> {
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
