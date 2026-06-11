import { AuthError, type AuthErrorType } from '../../domain/errors/AuthError';

/**
 * Extrae el código y mensaje de un error de Supabase.
 * Soporta objetos con shape { message?: string; code?: string },
 * objetos con .error, null, undefined y tipos desconocidos.
 */
function extractErrorInfo(error: unknown): { message: string; code: string } {
  if (error === null || error === undefined) {
    return { message: '', code: '' };
  }

  const obj = error as Record<string, unknown>;
  const message = typeof obj.message === 'string' ? obj.message : '';
  const code = typeof obj.code === 'string' ? obj.code : '';

  return { message, code };
}

function build(type: AuthErrorType, message: string, original: unknown): AuthError {
  return new AuthError(type, message, original);
}

/**
 * Traduce errores de Supabase a AuthError tipado con mensaje en español.
 */
export function translateSupabaseError(error: unknown): AuthError {
  const { message, code } = extractErrorInfo(error);
  const lowerMessage = message.toLowerCase();
  const lowerCode = code.toLowerCase();

  // --- Por código de Supabase ---
  if (lowerCode === 'auth/invalid-credentials') {
    return build(
      'INVALID_CREDENTIALS',
      'Credenciales inválidas. Verifica tu email y contraseña.',
      error,
    );
  }

  if (lowerCode === 'auth/email-not-confirmed') {
    return build(
      'EMAIL_NOT_CONFIRMED',
      'Tu email no ha sido confirmado. Revisa tu bandeja de entrada.',
      error,
    );
  }

  if (lowerCode === 'auth/user-not-found') {
    return build('USER_NOT_FOUND', 'No se encontró una cuenta con este email.', error);
  }

  if (lowerCode === 'auth/too-many-requests') {
    return build(
      'TOO_MANY_REQUESTS',
      'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
      error,
    );
  }

  if (lowerCode === 'auth/network-request-failed' || lowerCode === 'auth/network-error') {
    return build(
      'NETWORK_ERROR',
      'Error de conexión. Verifica tu internet e intenta de nuevo.',
      error,
    );
  }

  if (lowerCode === 'auth/email-already-in-use') {
    return build('EMAIL_ALREADY_EXISTS', 'El correo electrónico ya está registrado.', error);
  }

  if (lowerCode === 'auth/document-number-already-exists') {
    return build(
      'DOCUMENT_NUMBER_ALREADY_EXISTS',
      'El número de documento ya está registrado.',
      error,
    );
  }

  if (lowerCode === 'auth/weak-password') {
    return build('WEAK_PASSWORD', 'La contraseña debe tener al menos 8 caracteres.', error);
  }

  // --- Por contenido del mensaje (fallback) ---
  if (lowerMessage.includes('invalid login credentials')) {
    return build(
      'INVALID_CREDENTIALS',
      'Credenciales inválidas. Verifica tu email y contraseña.',
      error,
    );
  }

  if (lowerMessage.includes('email not confirmed')) {
    return build(
      'EMAIL_NOT_CONFIRMED',
      'Tu email no ha sido confirmado. Revisa tu bandeja de entrada.',
      error,
    );
  }

  if (lowerMessage.includes('user not found')) {
    return build('USER_NOT_FOUND', 'No se encontró una cuenta con este email.', error);
  }

  if (lowerMessage.includes('too many requests')) {
    return build(
      'TOO_MANY_REQUESTS',
      'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
      error,
    );
  }

  if (
    lowerMessage.includes('network') ||
    lowerMessage.includes('fetch failed') ||
    lowerMessage.includes('econnrefused')
  ) {
    return build(
      'NETWORK_ERROR',
      'Error de conexión. Verifica tu internet e intenta de nuevo.',
      error,
    );
  }

  if (
    lowerMessage.includes('email already in use') ||
    lowerMessage.includes('already registered')
  ) {
    return build('EMAIL_ALREADY_EXISTS', 'El correo electrónico ya está registrado.', error);
  }

  if (
    lowerMessage.includes('document number already exists') ||
    lowerMessage.includes('documento ya está registrado')
  ) {
    return build(
      'DOCUMENT_NUMBER_ALREADY_EXISTS',
      'El número de documento ya está registrado.',
      error,
    );
  }

  if (
    lowerMessage.includes('password should be at least') ||
    lowerMessage.includes('weak password')
  ) {
    return build('WEAK_PASSWORD', 'La contraseña debe tener al menos 8 caracteres.', error);
  }

  if (lowerMessage.includes('new password should be different')) {
    return build('SAME_PASSWORD', 'La nueva contraseña debe ser diferente a la actual.', error);
  }

  if (
    lowerMessage.includes('token has expired') ||
    lowerMessage.includes('invalid token') ||
    lowerMessage.includes('auth session missing')
  ) {
    return build(
      'TOKEN_EXPIRED',
      'El enlace de recuperación ha expirado. Solicita uno nuevo.',
      error,
    );
  }

  return build('UNKNOWN', 'Ocurrió un error inesperado. Intenta de nuevo.', error);
}
