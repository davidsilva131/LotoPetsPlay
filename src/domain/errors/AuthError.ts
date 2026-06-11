export type AuthErrorType =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'USER_NOT_FOUND'
  | 'TOO_MANY_REQUESTS'
  | 'NETWORK_ERROR'
  | 'EMAIL_ALREADY_EXISTS'
  | 'DOCUMENT_NUMBER_ALREADY_EXISTS'
  | 'WEAK_PASSWORD'
  | 'SAME_PASSWORD'
  | 'TOKEN_EXPIRED'
  | 'UNKNOWN';

export class AuthError extends Error {
  readonly type: AuthErrorType;
  readonly original?: unknown;

  constructor(type: AuthErrorType, message: string, original?: unknown) {
    super(message);
    this.name = 'AuthError';
    this.type = type;
    this.original = original;
  }
}
