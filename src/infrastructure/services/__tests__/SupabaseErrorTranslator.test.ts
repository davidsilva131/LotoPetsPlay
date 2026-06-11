import { describe, it, expect } from 'vitest';
import { translateSupabaseError } from '../SupabaseErrorTranslator';

describe('translateSupabaseError', () => {
  it('code auth/invalid-credentials → INVALID_CREDENTIALS', () => {
    const result = translateSupabaseError({
      code: 'auth/invalid-credentials',
      message: 'Invalid credentials',
    });

    expect(result.type).toBe('INVALID_CREDENTIALS');
    expect(result.message).toBe('Credenciales inválidas. Verifica tu email y contraseña.');
  });

  it('code auth/email-not-confirmed → EMAIL_NOT_CONFIRMED', () => {
    const result = translateSupabaseError({
      code: 'auth/email-not-confirmed',
      message: 'Email not confirmed',
    });

    expect(result.type).toBe('EMAIL_NOT_CONFIRMED');
    expect(result.message).toBe('Tu email no ha sido confirmado. Revisa tu bandeja de entrada.');
  });

  it('code auth/user-not-found → USER_NOT_FOUND', () => {
    const result = translateSupabaseError({
      code: 'auth/user-not-found',
      message: 'User not found',
    });

    expect(result.type).toBe('USER_NOT_FOUND');
    expect(result.message).toBe('No se encontró una cuenta con este email.');
  });

  it('code auth/too-many-requests → TOO_MANY_REQUESTS', () => {
    const result = translateSupabaseError({
      code: 'auth/too-many-requests',
      message: 'Too many requests',
    });

    expect(result.type).toBe('TOO_MANY_REQUESTS');
    expect(result.message).toBe('Demasiados intentos. Espera unos minutos e intenta de nuevo.');
  });

  it('code auth/weak-password → WEAK_PASSWORD', () => {
    const result = translateSupabaseError({
      code: 'auth/weak-password',
      message: 'Password is too weak',
    });

    expect(result.type).toBe('WEAK_PASSWORD');
    expect(result.message).toBe('La contraseña debe tener al menos 8 caracteres.');
  });

  it('message "Invalid login credentials" → INVALID_CREDENTIALS', () => {
    const result = translateSupabaseError({
      message: 'Invalid login credentials',
    });

    expect(result.type).toBe('INVALID_CREDENTIALS');
  });

  it('message "Email not confirmed" → EMAIL_NOT_CONFIRMED', () => {
    const result = translateSupabaseError({
      message: 'Email not confirmed',
    });

    expect(result.type).toBe('EMAIL_NOT_CONFIRMED');
  });

  it('message "User not found" → USER_NOT_FOUND', () => {
    const result = translateSupabaseError({
      message: 'User not found',
    });

    expect(result.type).toBe('USER_NOT_FOUND');
  });

  it('message "Too many requests" → TOO_MANY_REQUESTS', () => {
    const result = translateSupabaseError({
      message: 'Too many requests',
    });

    expect(result.type).toBe('TOO_MANY_REQUESTS');
  });

  it('message "Password should be at least 8 characters" → WEAK_PASSWORD', () => {
    const result = translateSupabaseError({
      message: 'Password should be at least 8 characters',
    });

    expect(result.type).toBe('WEAK_PASSWORD');
  });

  it('message "Weak password" → WEAK_PASSWORD', () => {
    const result = translateSupabaseError({
      message: 'Weak password',
    });

    expect(result.type).toBe('WEAK_PASSWORD');
  });

  it('error null → UNKNOWN', () => {
    const result = translateSupabaseError(null);

    expect(result.type).toBe('UNKNOWN');
    expect(result.message).toBe('Ocurrió un error inesperado. Intenta de nuevo.');
  });

  it('error undefined → UNKNOWN', () => {
    const result = translateSupabaseError(undefined);

    expect(result.type).toBe('UNKNOWN');
  });

  it('error string → UNKNOWN', () => {
    const result = translateSupabaseError('random string error');

    expect(result.type).toBe('UNKNOWN');
  });

  it('code auth/network-request-failed → NETWORK_ERROR', () => {
    const result = translateSupabaseError({
      code: 'auth/network-request-failed',
      message: 'Network error',
    });

    expect(result.type).toBe('NETWORK_ERROR');
  });

  it('code auth/email-already-in-use → EMAIL_ALREADY_EXISTS', () => {
    const result = translateSupabaseError({
      code: 'auth/email-already-in-use',
      message: 'Email already in use',
    });

    expect(result.type).toBe('EMAIL_ALREADY_EXISTS');
    expect(result.message).toBe('El correo electrónico ya está registrado.');
  });

  it('code auth/document-number-already-exists → DOCUMENT_NUMBER_ALREADY_EXISTS', () => {
    const result = translateSupabaseError({
      code: 'auth/document-number-already-exists',
      message: 'Document number already exists',
    });

    expect(result.type).toBe('DOCUMENT_NUMBER_ALREADY_EXISTS');
    expect(result.message).toBe('El número de documento ya está registrado.');
  });

  it('resultado es instancia de AuthError y Error', () => {
    const result = translateSupabaseError({
      code: 'auth/invalid-credentials',
      message: 'Invalid',
    });

    expect(result).toBeInstanceOf(Error);
  });

  it('message "New password should be different" → SAME_PASSWORD', () => {
    const result = translateSupabaseError({
      message: 'New password should be different from old password',
    });

    expect(result.type).toBe('SAME_PASSWORD');
  });

  it('message "Token has expired" → TOKEN_EXPIRED', () => {
    const result = translateSupabaseError({
      message: 'Token has expired',
    });

    expect(result.type).toBe('TOKEN_EXPIRED');
  });

  it('message "Auth session missing" → TOKEN_EXPIRED', () => {
    const result = translateSupabaseError({
      message: 'Auth session missing',
    });

    expect(result.type).toBe('TOKEN_EXPIRED');
  });

  it('preserves original error in result', () => {
    const original = { code: 'auth/test', message: 'test' };
    const result = translateSupabaseError(original);

    expect(result.original).toBe(original);
  });
});
