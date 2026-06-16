import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import type { PasswordResetRequestDTO } from '@/application/dto/auth/password-reset.dto';
import { requestPasswordResetSchema } from '@/lib/validations/reset-password.schema';
import { ZodError } from 'zod';

export interface RequestPasswordResetResult {
  success: boolean;
  error?: string;
}

export class RequestPasswordResetUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(data: PasswordResetRequestDTO): Promise<RequestPasswordResetResult> {
    try {
      // Validar entrada con Zod
      const validatedData = requestPasswordResetSchema.parse(data);

      // Ejecutar solicitud de reset
      await this.authRepository.resetPassword(validatedData.email);

      return {
        success: true,
      };
    } catch (error) {
      if (error instanceof ZodError) {
        const firstError = error.issues[0];
        return {
          success: false,
          error: firstError.message,
        };
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al solicitar reset de contraseña',
      };
    }
  }
}
