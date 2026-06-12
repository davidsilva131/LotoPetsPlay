import { DomainError } from './DomainError';

export class InvalidEmailError extends DomainError {
  readonly code = 'INVALID_EMAIL' as const;

  constructor(email: string) {
    super(`Email inválido: ${email}`);
    this.name = 'InvalidEmailError';
  }
}
