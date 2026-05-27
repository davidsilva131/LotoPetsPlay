import { IAuthRepository, AuthResponse } from '../../domain/repositories/IAuthRepository';
import { RegisterData } from '../../domain/entities/RegisterData';

export class RegisterUserUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(data: RegisterData): Promise<AuthResponse> {
    // Validaciones adicionales si son necesarias
    if (data.password !== data.confirmPassword) {
      return {
        user: null,
        error: 'Las contraseñas no coinciden',
      };
    }

    const result = await this.authRepository.register(data);

    return result;
  }
}
