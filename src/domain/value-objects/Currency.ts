import { NegativeAmountError } from '../errors/NegativeAmountError';
import { InvalidAmountError } from '../errors/InvalidAmountError';
import { CurrencyMismatchError } from '../errors/CurrencyMismatchError';

type CurrencyCode = 'USD' | 'VES';

export class Currency {
  readonly amount: number;
  readonly code: CurrencyCode;

  private constructor(amount: number, code: CurrencyCode) {
    this.amount = amount;
    this.code = code;
  }

  static of(amount: number, code: CurrencyCode): Currency {
    if (!Number.isFinite(amount)) {
      throw new InvalidAmountError(amount);
    }
    if (amount < 0) {
      throw new NegativeAmountError(amount);
    }
    return new Currency(Math.round(amount * 100) / 100, code);
  }

  add(other: Currency): Currency {
    if (this.code !== other.code) {
      throw new CurrencyMismatchError(this.code, other.code);
    }
    return Currency.of(this.amount + other.amount, this.code);
  }

  subtract(other: Currency): Currency {
    if (this.code !== other.code) {
      throw new CurrencyMismatchError(this.code, other.code);
    }
    return Currency.of(this.amount - other.amount, this.code);
  }

  toCents(): number {
    return Math.round(this.amount * 100);
  }

  equals(other: Currency): boolean {
    return this.amount === other.amount && this.code === other.code;
  }

  toString(): string {
    return `${this.amount} ${this.code}`;
  }
}
