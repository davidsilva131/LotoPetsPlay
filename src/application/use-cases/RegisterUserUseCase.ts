import { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import type { RegisterDataDTO } from '../../application/dto/auth/register-data.dto';
import { AuthSession } from '../../domain/entities/AuthSession';
import type { AuthErrorType } from '../../domain/errors/AuthError';

export interface RegisterUserResult {
  success: boolean;
  session?: AuthSession;
  error?: string;
  errorType?: AuthErrorType;
}

export class RegisterUserUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(data: RegisterDataDTO): Promise<RegisterUserResult> {
    if (data.password !== data.confirmPassword) {
      return {
        success: false,
        error: 'Las contraseñas no coinciden',
        errorType: 'UNKNOWN',
      };
    }

    try {
      const session = await this.authRepository.signUp(data);

      return {
        success: true,
        session,
      };
    } catch (error) {
      const authError = error as { type?: AuthErrorType; message?: string };
      return {
        success: false,
        error: authError.message ?? 'Error al registrar usuario',
        errorType: authError.type,
      };
    }
  }
}
