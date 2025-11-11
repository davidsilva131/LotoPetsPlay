import { IAuthRepository, AuthResponse } from '../../domain/repositories/IAuthRepository';
import { LoginCredentials } from '../../domain/entities/LoginCredentials';

export class LoginUserUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(credentials: LoginCredentials): Promise<AuthResponse> {
    // Asumimos que emailOrUsername es el email
    return await this.authRepository.login(credentials.emailOrUsername, credentials.password);
  }
}
