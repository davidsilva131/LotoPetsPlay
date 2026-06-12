import { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import type { PasswordResetDataDTO } from '@/application/dto/auth/password-reset.dto';
import { resetPasswordSchema } from '@/lib/validations/reset-password.schema';
import { ZodError } from 'zod';

export interface ResetPasswordResult {
  success: boolean;
  error?: string;
}

export class ResetPasswordUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(data: PasswordResetDataDTO): Promise<ResetPasswordResult> {
    try {
      // Validar entrada con Zod
      const validatedData = resetPasswordSchema.parse(data);

      // Ejecutar actualización de contraseña
      await this.authRepository.updatePassword(validatedData.password);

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
        error: error instanceof Error ? error.message : 'Error al actualizar contraseña',
      };
    }
  }
}
