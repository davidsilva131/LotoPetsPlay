import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { LoginCredentials } from '@/domain/entities/LoginCredentials';
import { AuthSession } from '@/domain/entities/AuthSession';
import { EmailNotConfirmedError } from '@/domain/errors/EmailNotConfirmedError';

export class LoginUserUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(credentials: LoginCredentials): Promise<AuthSession> {
    const session = await this.authRepository.signInWithPassword(credentials);

    if (!session.email) {
      throw new EmailNotConfirmedError();
    }

    return session;
  }
}
