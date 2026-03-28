import { supabase, supabaseAdmin } from '../config/supabase';
import { IAuthRepository, AuthResponse } from '../../domain/repositories/IAuthRepository';
import { RegisterData } from '../../domain/entities/RegisterData';
import { User } from '../../domain/entities/User';
import { PasswordResetRequest } from '../../domain/entities/PasswordReset';
import { 
  sanitizeEmail, 
  sanitizeString, 
  sanitizePhoneNumber, 
  sanitizeDocumentNumber,
  preventSqlInjection 
} from '@/lib/utils/sanitization';
import { authLogger, AuthEventType } from '@/lib/utils/auth-logger';

export class AuthRepository implements IAuthRepository {
  constructor() {
    console.log('🏗️ AuthRepository - Constructor llamado')
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    // Validar email duplicado
    const { data: emailExists, error: emailError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', sanitizeEmail(data.email))
      .maybeSingle();
    if (emailExists) {
      await authLogger.log({
        eventType: AuthEventType.REGISTER_FAILED,
        email: data.email,
        success: false,
        errorMessage: 'El correo ya está registrado.',
      });
      return {
        user: null,
        error: 'email',
      };
    }

    // Validar documento duplicado
    const { data: docExists, error: docError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('document_number', sanitizeDocumentNumber(data.documentNumber))
      .maybeSingle();
    if (docExists) {
      await authLogger.log({
        eventType: AuthEventType.REGISTER_FAILED,
        email: data.email,
        success: false,
        errorMessage: 'El documento ya está registrado.',
      });
      return {
        user: null,
        error: 'document_number',
      };
    }

    console.log('📡 AuthRepository.register - Iniciando registro en Supabase')
    console.log('📡 Datos recibidos:', { email: data.email, firstName: data.firstName })

    // Log del intento de registro
    await authLogger.log({
      eventType: AuthEventType.REGISTER_ATTEMPT,
      email: data.email,
      success: false,
    })

    try {
      // Sanitizar todos los datos de entrada
      const sanitizedData = {
        email: sanitizeEmail(data.email),
        password: data.password, // No sanitizar contraseña, solo validar
        firstName: sanitizeString(data.firstName),
        lastName: sanitizeString(data.lastName),
        phoneNumber: sanitizePhoneNumber(data.phoneNumber),
        documentType: data.documentType,
        documentNumber: sanitizeDocumentNumber(data.documentNumber),
      };

      // Prevenir inyección SQL en campos de texto
      sanitizedData.email = preventSqlInjection(sanitizedData.email)
      sanitizedData.firstName = preventSqlInjection(sanitizedData.firstName)
      sanitizedData.lastName = preventSqlInjection(sanitizedData.lastName)

      console.log('✅ Datos sanitizados correctamente')
      
      // 1. Registrar usuario en Supabase Auth
      // El trigger automático creará el perfil en la tabla profiles
      console.log('📡 Llamando a supabase.auth.signUp()...')
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: sanitizedData.email,
        password: sanitizedData.password,
        options: {
          data: {
            first_name: sanitizedData.firstName,
            last_name: sanitizedData.lastName,
            phone_number: sanitizedData.phoneNumber,
            document_type: sanitizedData.documentType,
            document_number: sanitizedData.documentNumber,
          },
        },
      });

      if (authError) {
        console.error('❌ Error en signUp:', authError)
        
        // Log del fallo de registro
        await authLogger.log({
          eventType: AuthEventType.REGISTER_FAILED,
          email: data.email,
          success: false,
          errorMessage: authError.message,
        })
        
        return {
          user: null,
          error: authError.message,
        };
      }

      if (!authData.user) {
        await authLogger.log({
          eventType: AuthEventType.REGISTER_FAILED,
          email: data.email,
          success: false,
          errorMessage: 'Failed to create user',
        })
        
        return {
          user: null,
          error: 'Failed to create user',
        };
      }

      console.log('✅ Usuario creado en Supabase Auth:', authData.user.id)
      console.log('✅ El perfil se creará automáticamente mediante trigger de base de datos')

      // Log de seguridad (sin información sensible)
      console.log('🔒 Registro exitoso:', {
        userId: authData.user.id,
        email: sanitizedData.email,
        timestamp: new Date().toISOString(),
      })

      // Log del éxito de registro
      await authLogger.log({
        eventType: AuthEventType.REGISTER_SUCCESS,
        userId: authData.user.id,
        email: sanitizedData.email,
        success: true,
      })

      // 2. Mapear a entidad User
      const user: User = {
        id: authData.user.id,
        email: sanitizedData.email,
        firstName: sanitizedData.firstName,
        lastName: sanitizedData.lastName,
        phoneNumber: sanitizedData.phoneNumber,
        documentType: sanitizedData.documentType,
        documentNumber: sanitizedData.documentNumber,
        createdAt: new Date(),
      };

      return {
        user,
        error: null,
      };
    } catch (error) {
      console.error('💥 Error inesperado:', error)
      return {
        user: null,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      // Sanitizar y validar datos de entrada
      const sanitizedEmail = preventSqlInjection(sanitizeEmail(email))
      
      console.log('🔐 Intento de login:', { email: sanitizedEmail, timestamp: new Date().toISOString() })
      
      // Log del intento de login
      await authLogger.log({
        eventType: AuthEventType.LOGIN_ATTEMPT,
        email: sanitizedEmail,
        success: false,
      })
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: sanitizedEmail,
        password, // Supabase maneja la contraseña de forma segura
      });

      if (error) {
        console.warn('⚠️ Login fallido:', { email: sanitizedEmail, error: error.message })
        
        // Traducir errores comunes
        let errorMessage = error.message
        if (error.message.includes('Email not confirmed')) {
          errorMessage = 'Debes confirmar tu email antes de iniciar sesión. Revisa tu bandeja de entrada.'
        } else if (error.message.includes('Invalid login credentials')) {
          errorMessage = 'Credenciales inválidas. Verifica tu email y contraseña.'
        }
        
        // Log del fallo de login
        await authLogger.log({
          eventType: AuthEventType.LOGIN_FAILED,
          email: sanitizedEmail,
          success: false,
          errorMessage: error.message,
        })
        
        return {
          user: null,
          error: errorMessage,
        };
      }

      if (!data.user) {
        console.warn('⚠️ Login fallido: No se recibió usuario')
        
        await authLogger.log({
          eventType: AuthEventType.LOGIN_FAILED,
          email: sanitizedEmail,
          success: false,
          errorMessage: 'Failed to login',
        })
        
        return {
          user: null,
          error: 'Failed to login',
        };
      }

      // SEGURIDAD: Verificar que el email esté confirmado
      if (!data.user.email_confirmed_at) {
        console.warn('⚠️ Login bloqueado: Email no confirmado')
        
        await authLogger.log({
          eventType: AuthEventType.LOGIN_FAILED,
          email: sanitizedEmail,
          userId: data.user.id,
          success: false,
          errorMessage: 'Email not confirmed',
        })
        
        // Cerrar la sesión automáticamente
        await supabase.auth.signOut()
        
        return {
          user: null,
          error: 'Debes confirmar tu email antes de iniciar sesión. Revisa tu bandeja de entrada.',
        };
      }

      console.log('✅ Login exitoso:', { userId: data.user.id, email: sanitizedEmail })
      
      // Log del éxito de login
      await authLogger.log({
        eventType: AuthEventType.LOGIN_SUCCESS,
        userId: data.user.id,
        email: sanitizedEmail,
        success: true,
      })

      // Obtener el balance del perfil
      const { data: profile } = await supabase
        .from('profiles')
        .select('balance')
        .eq('id', data.user.id)
        .single();

      const user: User = {
        id: data.user.id,
        email: data.user.email!,
        firstName: data.user.user_metadata.first_name,
        lastName: data.user.user_metadata.last_name,
        phoneNumber: data.user.user_metadata.phone_number,
        documentType: data.user.user_metadata.document_type,
        documentNumber: data.user.user_metadata.document_number,
        createdAt: new Date(data.user.created_at),
        balance: profile?.balance || 0,
      };

      return {
        user,
        error: null,
      };
    } catch (error) {
      return {
        user: null,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  async logout(): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.signOut();
      return {
        error: error ? error.message : null,
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return null;

      return {
        id: user.id,
        email: user.email!,
        firstName: user.user_metadata.first_name,
        lastName: user.user_metadata.last_name,
        phoneNumber: user.user_metadata.phone_number,
        documentType: user.user_metadata.document_type,
        documentNumber: user.user_metadata.document_number,
        createdAt: new Date(user.created_at),
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Solicitar reset de contraseña
   * Envía email con link de recuperación
   */
  async requestPasswordReset(data: PasswordResetRequest): Promise<{ error: string | null }> {
    try {
      // Sanitizar email
      const sanitizedEmail = preventSqlInjection(sanitizeEmail(data.email));

      console.log('📧 [AUTH-REPO] Solicitando reset de contraseña para:', sanitizedEmail);

      // Determinar la URL base para el redirect
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 
        (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
      const redirectUrl = `${appUrl}/reset-password`;
      
      console.log('🔗 [AUTH-REPO] Redirect URL:', redirectUrl);

      // Log del intento
      await authLogger.log({
        eventType: AuthEventType.PASSWORD_RESET_REQUEST,
        email: sanitizedEmail,
        success: false,
      });

      // Supabase enviará automáticamente el email con el link de recuperación
      const { error } = await supabase.auth.resetPasswordForEmail(sanitizedEmail, {
        redirectTo: redirectUrl,
      });

      if (error) {
        console.error('❌ [AUTH-REPO] Error al solicitar reset:', error.message);
        
        await authLogger.log({
          eventType: AuthEventType.PASSWORD_RESET_REQUEST,
          email: sanitizedEmail,
          success: false,
          errorMessage: error.message,
        });

        return { error: error.message };
      }

      console.log('✅ [AUTH-REPO] Email de recuperación enviado');
      
      await authLogger.log({
        eventType: AuthEventType.PASSWORD_RESET_REQUEST,
        email: sanitizedEmail,
        success: true,
      });

      return { error: null };
    } catch (error) {
      console.error('💥 [AUTH-REPO] Error inesperado:', error);
      return {
        error: error instanceof Error ? error.message : 'Error desconocido',
      };
    }
  }

  /**
   * Actualizar contraseña del usuario autenticado
   * Se usa después de que el usuario hace clic en el link del email
   */
  async resetPassword(password: string): Promise<{ error: string | null }> {
    try {
      console.log('🔐 [AUTH-REPO] Actualizando contraseña...');

      // Actualizar contraseña
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        console.error('❌ [AUTH-REPO] Error al actualizar contraseña:', error.message);
        
        await authLogger.log({
          eventType: AuthEventType.PASSWORD_RESET_COMPLETE,
          success: false,
          errorMessage: error.message,
        });

        // Traducir mensajes de error de Supabase al español
        let errorMessage = error.message;
        if (error.message.includes('New password should be different from the old password')) {
          errorMessage = 'La nueva contraseña debe ser diferente a la contraseña anterior';
        } else if (error.message.includes('Password should be at least')) {
          errorMessage = 'La contraseña debe tener al menos 6 caracteres';
        } else if (error.message.includes('Auth session missing')) {
          errorMessage = 'Sesión expirada. Solicita un nuevo enlace de recuperación';
        }

        return { error: errorMessage };
      }

      console.log('✅ [AUTH-REPO] Contraseña actualizada exitosamente');
      
      await authLogger.log({
        eventType: AuthEventType.PASSWORD_RESET_COMPLETE,
        success: true,
      });

      return { error: null };
    } catch (error) {
      console.error('💥 [AUTH-REPO] Error inesperado:', error);
      return {
        error: error instanceof Error ? error.message : 'Error desconocido',
      };
    }
  }
}
