import { IAuthRepository } from '@/src/domain/repositories/IAuthRepository';
import { PasswordResetData } from '@/src/domain/entities/PasswordReset';
import { resetPasswordSchema } from '@/lib/validations/reset-password.schema';
import { ZodError } from 'zod';

export class ResetPasswordUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(data: PasswordResetData): Promise<{ success: boolean; error: string | null }> {
    try {
      console.log('🔄 [USE-CASE] Ejecutando ResetPasswordUseCase');

      // Validar entrada con Zod
      const validatedData = resetPasswordSchema.parse(data);

      // Ejecutar actualización de contraseña
      const result = await this.authRepository.resetPassword(validatedData.password);

      if (result.error) {
        return {
          success: false,
          error: result.error,
        };
      }

      return {
        success: true,
        error: null,
      };
    } catch (error) {
      console.error('❌ [USE-CASE] Error en ResetPasswordUseCase:', error);

      if (error instanceof ZodError) {
        const firstError = error.issues[0];
        return {
          success: false,
          error: firstError.message,
        };
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
      };
    }
  }
}
