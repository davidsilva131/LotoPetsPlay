import type { Session } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';
import { translateSupabaseError } from '../services/SupabaseErrorTranslator';
import type { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import type { LoginCredentialsDTO } from '../../application/dto/auth/login-credentials.dto';
import type { RegisterDataDTO } from '../../application/dto/auth/register-data.dto';
import type { UserProfileDTO } from '../../application/dto/auth/user-profile.dto';
import type { AuthSession } from '../../domain/entities/AuthSession';

/**
 * Convierte una Session de Supabase a AuthSession de dominio.
 */
function toAuthSession(session: Session): AuthSession {
  return {
    userId: session.user.id,
    email: session.user.email ?? '',
    accessToken: session.access_token,
    expiresAt: session.expires_at ?? null,
    createdAt: session.user.created_at ?? '',
    userMetadata: {
      first_name: session.user.user_metadata?.first_name,
      last_name: session.user.user_metadata?.last_name,
      phone_number: session.user.user_metadata?.phone_number,
      document_type: session.user.user_metadata?.document_type,
      document_number: session.user.user_metadata?.document_number,
    },
  };
}

/**
 * Repositorio de autenticación que integra con Supabase Auth.
 * Implementa IAuthRepository desde la capa de dominio.
 *
 * Responsabilidades:
 * - Llamar a Supabase Auth y mapear resultados a entidades de dominio.
 * - Traducir errores de Supabase via translateSupabaseError.
 *
 * NO se encarga de:
 * - Sanitización de emails (Supabase usa queries parametrizadas).
 * - Enriquecimiento de perfil (eso es responsabilidad del hook/caso de uso).
 * - Verificación de email confirmado (eso es responsabilidad del caso de uso).
 */
export class SupabaseAuthRepository implements IAuthRepository {
  /**
   * Inicia sesión con email y contraseña.
   * Lanza AuthError si las credenciales son inválidas o el email no está confirmado.
   */
  async signInWithPassword(credentials: LoginCredentialsDTO): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.emailOrUsername,
      password: credentials.password,
    });

    if (error) {
      throw translateSupabaseError(error);
    }

    return toAuthSession(data.session);
  }

  /**
   * Registra un nuevo usuario via API route (preserva duplicate checking).
   * Lanza AuthError si el email ya está registrado o los datos son inválidos.
   * No auto-login: el usuario debe iniciar sesión manualmente después de confirmar su email.
   */
  async signUp(data: RegisterDataDTO): Promise<AuthSession> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { confirmPassword: _confirmPassword, ...payload } = data;

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      const errorCode =
        result.error === 'email'
          ? 'auth/email-already-in-use'
          : result.error === 'document_number'
            ? 'auth/document-number-already-exists'
            : undefined;

      throw translateSupabaseError({
        message: result.message || 'Registration failed',
        code: errorCode,
      });
    }

    return {
      userId: result.userId,
      email: data.email,
      accessToken: '',
      expiresAt: null,
      createdAt: new Date().toISOString(),
      userMetadata: {
        first_name: data.firstName,
        last_name: data.lastName,
        phone_number: data.phoneNumber,
        document_type: data.documentType,
        document_number: data.documentNumber,
      },
    };
  }

  /**
   * Cierra la sesión actual.
   */
  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw translateSupabaseError(error);
    }
  }

  /**
   * Solicita un email de recuperación de contraseña.
   * El redirect apunta a /reset-password en el dominio actual.
   */
  async resetPassword(email: string): Promise<void> {
    const redirectUrl = `${window.location.origin}/reset-password`;

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });

    if (error) {
      throw translateSupabaseError(error);
    }
  }

  /**
   * Actualiza la contraseña del usuario autenticado.
   * Requiere que el usuario tenga una sesión activa (token válido).
   */
  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw translateSupabaseError(error);
    }
  }

  /**
   * Refresca la sesión actual usando el refresh token almacenado.
   * Lanza AuthError si el token ha expirado o es inválido.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async refreshSession(_refreshToken: string): Promise<AuthSession> {
    const { data, error } = await supabase.auth.refreshSession();

    if (error) {
      throw translateSupabaseError(error);
    }

    if (!data.session) {
      throw translateSupabaseError({
        message: 'No session returned after refresh',
        code: 'auth/session-refresh-failed',
      });
    }

    return toAuthSession(data.session);
  }

  /**
   * Obtiene la sesión actual del usuario.
   * Retorna null si no hay sesión activa.
   */
  async getCurrentSession(): Promise<AuthSession | null> {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw translateSupabaseError(error);
    }

    if (!data.session) {
      return null;
    }

    return toAuthSession(data.session);
  }

  async getProfile(userId: string): Promise<UserProfileDTO> {
    const { data, error } = await supabase
      .from('profiles')
      .select('balance, balance_ves, avatar_url, username')
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw translateSupabaseError(
        error ?? { message: 'Profile not found', code: 'profile/not-found' },
      );
    }

    return {
      balance: data.balance ?? 0,
      balance_ves: data.balance_ves ?? 0,
      avatar_url: data.avatar_url ?? null,
      username: data.username ?? null,
    };
  }
}
