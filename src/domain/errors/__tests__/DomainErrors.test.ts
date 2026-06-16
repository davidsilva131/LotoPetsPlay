import { describe, it, expect } from 'vitest';
import { DomainError } from '../DomainError';
import { InvalidEmailError } from '../InvalidEmailError';
import { NegativeAmountError } from '../NegativeAmountError';
import { InvalidAmountError } from '../InvalidAmountError';
import { InsufficientBalanceError } from '../InsufficientBalanceError';
import { CurrencyMismatchError } from '../CurrencyMismatchError';
import { InvalidDisplayNameError } from '../InvalidDisplayNameError';
import { InvalidDocumentNumberError } from '../InvalidDocumentNumberError';

describe('InvalidEmailError', () => {
  it('extiende DomainError', () => {
    const error = new InvalidEmailError('bad@');

    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(Error);
  });

  it('tiene code INVALID_EMAIL', () => {
    const error = new InvalidEmailError('bad@');

    expect(error.code).toBe('INVALID_EMAIL');
  });

  it('message incluye el email recibido', () => {
    const error = new InvalidEmailError('bad@');

    expect(error.message).toContain('bad@');
  });

  it('name es InvalidEmailError', () => {
    const error = new InvalidEmailError('bad@');

    expect(error.name).toBe('InvalidEmailError');
  });
});

describe('NegativeAmountError', () => {
  it('extiende DomainError', () => {
    const error = new NegativeAmountError(-100);

    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene code NEGATIVE_AMOUNT', () => {
    const error = new NegativeAmountError(-100);

    expect(error.code).toBe('NEGATIVE_AMOUNT');
  });

  it('message incluye el monto', () => {
    const error = new NegativeAmountError(-50);

    expect(error.message).toContain('-50');
  });

  it('amount es accesible', () => {
    const error = new NegativeAmountError(-100);

    expect(error.amount).toBe(-100);
  });
});

describe('InvalidAmountError', () => {
  it('extiende DomainError', () => {
    const error = new InvalidAmountError(Infinity);

    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene code INVALID_AMOUNT', () => {
    const error = new InvalidAmountError(NaN);

    expect(error.code).toBe('INVALID_AMOUNT');
  });

  it('amount es accesible', () => {
    const error = new InvalidAmountError(NaN);

    expect(error.amount).toBe(NaN);
  });
});

describe('InsufficientBalanceError', () => {
  it('extiende DomainError', () => {
    const error = new InsufficientBalanceError();

    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene code INSUFFICIENT_BALANCE', () => {
    const error = new InsufficientBalanceError();

    expect(error.code).toBe('INSUFFICIENT_BALANCE');
  });

  it('message por defecto', () => {
    const error = new InsufficientBalanceError();

    expect(error.message).toBeDefined();
    expect(error.message.length).toBeGreaterThan(0);
  });
});

describe('CurrencyMismatchError', () => {
  it('extiende DomainError', () => {
    const error = new CurrencyMismatchError('USD', 'VES');

    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene code CURRENCY_MISMATCH', () => {
    const error = new CurrencyMismatchError('USD', 'VES');

    expect(error.code).toBe('CURRENCY_MISMATCH');
  });

  it('exponen expected y actual', () => {
    const error = new CurrencyMismatchError('USD', 'VES');

    expect(error.expected).toBe('USD');
    expect(error.actual).toBe('VES');
  });
});

describe('InvalidDisplayNameError', () => {
  it('extiende DomainError', () => {
    const error = new InvalidDisplayNameError('A');

    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene code INVALID_DISPLAY_NAME', () => {
    const error = new InvalidDisplayNameError('A');

    expect(error.code).toBe('INVALID_DISPLAY_NAME');
  });

  it('length es accesible', () => {
    const error = new InvalidDisplayNameError('A');

    expect(error.length).toBe(1);
  });
});

describe('InvalidDocumentNumberError', () => {
  it('extiende DomainError', () => {
    const error = new InvalidDocumentNumberError('12', 'CC');

    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene code INVALID_DOCUMENT_NUMBER', () => {
    const error = new InvalidDocumentNumberError('12', 'CC');

    expect(error.code).toBe('INVALID_DOCUMENT_NUMBER');
  });

  it('exponen value y type', () => {
    const error = new InvalidDocumentNumberError('12', 'CC');

    expect(error.value).toBe('12');
    expect(error.type).toBe('CC');
  });
});
