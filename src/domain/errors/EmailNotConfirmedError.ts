export class EmailNotConfirmedError extends Error {
  readonly type = 'EMAIL_NOT_CONFIRMED' as const;

  constructor(message = 'Tu email no ha sido confirmado. Revisa tu bandeja de entrada.') {
    super(message);
    this.name = 'EmailNotConfirmedError';
  }
}
