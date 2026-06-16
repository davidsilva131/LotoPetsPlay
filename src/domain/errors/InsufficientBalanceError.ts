import { DomainError } from './DomainError';

export class InsufficientBalanceError extends DomainError {
  readonly code = 'INSUFFICIENT_BALANCE' as const;

  constructor(message?: string) {
    super(message ?? 'Saldo insuficiente para realizar la operación');
    this.name = 'InsufficientBalanceError';
  }
}
