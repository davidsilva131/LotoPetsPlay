import { describe, it, expect } from 'vitest';
import { AuthError } from '../AuthError';
import { EmailNotConfirmedError } from '../EmailNotConfirmedError';

describe('AuthError', () => {
  it('constructor设置typey message', () => {
    const error = new AuthError('INVALID_CREDENTIALS', 'Credenciales inválidas');

    expect(error.type).toBe('INVALID_CREDENTIALS');
    expect(error.message).toBe('Credenciales inválidas');
    expect(error.name).toBe('AuthError');
  });

  it('es instancia de Error y AuthError', () => {
    const error = new AuthError('UNKNOWN', 'test');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AuthError);
  });

  it('campo original es opcional', () => {
    const withoutOriginal = new AuthError('UNKNOWN', 'test');
    const withOriginal = new AuthError('UNKNOWN', 'test', { code: 500 });

    expect(withoutOriginal.original).toBeUndefined();
    expect(withOriginal.original).toEqual({ code: 500 });
  });

  it('soporta todos los AuthErrorType', () => {
    const types = [
      'INVALID_CREDENTIALS',
      'EMAIL_NOT_CONFIRMED',
      'USER_NOT_FOUND',
      'TOO_MANY_REQUESTS',
      'NETWORK_ERROR',
      'EMAIL_ALREADY_EXISTS',
      'DOCUMENT_NUMBER_ALREADY_EXISTS',
      'WEAK_PASSWORD',
      'SAME_PASSWORD',
      'TOKEN_EXPIRED',
      'UNKNOWN',
    ] as const;

    for (const type of types) {
      const error = new AuthError(type, `Error: ${type}`);
      expect(error.type).toBe(type);
    }
  });
});

describe('EmailNotConfirmedError', () => {
  it('constructor con message por defecto', () => {
    const error = new EmailNotConfirmedError();

    expect(error.message).toBe('Tu email no ha sido confirmado. Revisa tu bandeja de entrada.');
    expect(error.name).toBe('EmailNotConfirmedError');
    expect(error.type).toBe('EMAIL_NOT_CONFIRMED');
  });

  it('constructor con message personalizado', () => {
    const error = new EmailNotConfirmedError('Email no confirmado');

    expect(error.message).toBe('Email no confirmado');
  });

  it('es instancia de Error y EmailNotConfirmedError', () => {
    const error = new EmailNotConfirmedError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(EmailNotConfirmedError);
  });
});
