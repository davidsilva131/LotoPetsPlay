import { DomainError } from './DomainError';

export class WeakPasswordError extends DomainError {
  readonly code = 'WEAK_PASSWORD' as const;

  constructor(reasons: string[]) {
    super(`Contraseña débil: ${reasons.join(', ')}`);
    this.name = 'WeakPasswordError';
    this.reasons = reasons;
  }

  readonly reasons: string[];
}
