import { DomainError } from './DomainError';

export class NegativeAmountError extends DomainError {
  readonly code = 'NEGATIVE_AMOUNT' as const;
  readonly amount: number;

  constructor(amount: number) {
    super(`Monto negativo no permitido: ${amount}`);
    this.name = 'NegativeAmountError';
    this.amount = amount;
  }
}
