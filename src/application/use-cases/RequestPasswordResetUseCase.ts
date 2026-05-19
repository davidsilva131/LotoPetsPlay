import { IAuthRepository } from '@/src/domain/repositories/IAuthRepository';
import { PasswordResetRequest } from '@/src/domain/entities/PasswordReset';
import { requestPasswordResetSchema } from '@/lib/validations/reset-password.schema';
import { ZodError } from 'zod';

export class RequestPasswordResetUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(data: PasswordResetRequest): Promise<{ success: boolean; error: string | null }> {
    try {
      console.log('🔄 [USE-CASE] Ejecutando RequestPasswordResetUseCase');

      // Validar entrada con Zod
      const validatedData = requestPasswordResetSchema.parse(data);

      // Ejecutar solicitud de reset
      const result = await this.authRepository.requestPasswordReset(validatedData);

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
      console.error('❌ [USE-CASE] Error en RequestPasswordResetUseCase:', error);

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
