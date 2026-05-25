import { IAuthRepository, AuthResponse } from '../../domain/repositories/IAuthRepository';
import { RegisterData } from '../../domain/entities/RegisterData';

export class RegisterUserUseCase {
  constructor(private authRepository: IAuthRepository) {
    console.log('🎯 RegisterUserUseCase - Constructor llamado');
  }

  async execute(data: RegisterData): Promise<AuthResponse> {
    console.log('🎯 RegisterUserUseCase.execute - INICIADO');
    console.log('🎯 Datos recibidos:', data);

    // Validaciones adicionales si son necesarias
    if (data.password !== data.confirmPassword) {
      console.log('❌ Las contraseñas no coinciden');
      return {
        user: null,
        error: 'Las contraseñas no coinciden',
      };
    }

    console.log('🎯 Llamando a authRepository.register()');
    const result = await this.authRepository.register(data);
    console.log('🎯 Resultado del repositorio:', result);
    return result;
  }
}
