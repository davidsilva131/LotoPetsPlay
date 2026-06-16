import { DomainError } from './DomainError';

export class CurrencyMismatchError extends DomainError {
  readonly code = 'CURRENCY_MISMATCH' as const;
  readonly expected: string;
  readonly actual: string;

  constructor(expected: string, actual: string) {
    super(`Mismatch de moneda: esperado ${expected}, recibido ${actual}`);
    this.name = 'CurrencyMismatchError';
    this.expected = expected;
    this.actual = actual;
  }
}
