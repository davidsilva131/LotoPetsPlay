import { DomainError } from './DomainError';

export class InvalidAmountError extends DomainError {
  readonly code = 'INVALID_AMOUNT' as const;
  readonly amount: number;

  constructor(amount: number) {
    super(`Monto inválido: ${amount}`);
    this.name = 'InvalidAmountError';
    this.amount = amount;
  }
}
