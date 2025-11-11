import { supabase } from '../config/supabase';
import { IAuthRepository, AuthResponse } from '../../domain/repositories/IAuthRepository';
import { RegisterData } from '../../domain/entities/RegisterData';
import { User } from '../../domain/entities/User';

export class AuthRepository implements IAuthRepository {
  constructor() {
    console.log('🏗️ AuthRepository - Constructor llamado')
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    console.log('📡 AuthRepository.register - Iniciando registro en Supabase')
    console.log('📡 Datos recibidos:', { email: data.email, firstName: data.firstName })
    
    try {
      // 1. Registrar usuario en Supabase Auth
      // El trigger automático creará el perfil en la tabla profiles
      console.log('📡 Llamando a supabase.auth.signUp()...')
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            first_name: data.firstName,
            last_name: data.lastName,
            phone_number: data.phoneNumber,
            document_type: data.documentType,
            document_number: data.documentNumber,
          },
        },
      });

      if (authError) {
        console.error('❌ Error en signUp:', authError)
        return {
          user: null,
          error: authError.message,
        };
      }

      if (!authData.user) {
        return {
          user: null,
          error: 'Failed to create user',
        };
      }

      console.log('✅ Usuario creado en Supabase Auth:', authData.user.id)
      console.log('✅ El trigger creará automáticamente el perfil en la tabla profiles')

      // 2. Mapear a entidad User
      const user: User = {
        id: authData.user.id,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        phoneNumber: data.phoneNumber,
        documentType: data.documentType,
        documentNumber: data.documentNumber,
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
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return {
          user: null,
          error: error.message,
        };
      }

      if (!data.user) {
        return {
          user: null,
          error: 'Failed to login',
        };
      }

      const user: User = {
        id: data.user.id,
        email: data.user.email!,
        firstName: data.user.user_metadata.first_name,
        lastName: data.user.user_metadata.last_name,
        phoneNumber: data.user.user_metadata.phone_number,
        documentType: data.user.user_metadata.document_type,
        documentNumber: data.user.user_metadata.document_number,
        createdAt: new Date(data.user.created_at),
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
}
