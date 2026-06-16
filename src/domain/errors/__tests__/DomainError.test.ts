import { describe, it, expect } from 'vitest';
import { DomainError } from '../DomainError';

class TestDomainError extends DomainError {
  readonly code = 'TEST_ERROR';
}

describe('DomainError', () => {
  it('es clase abstracta que extiende Error', () => {
    const error = new TestDomainError('test message');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
  });

  it('tiene name "DomainError"', () => {
    const error = new TestDomainError('msg');

    expect(error.name).toBe('DomainError');
  });

  it('tiene code abstracto', () => {
    const error = new TestDomainError('msg');

    expect(error.code).toBe('TEST_ERROR');
  });

  it('preserva stack trace', () => {
    const error = new TestDomainError('msg');

    expect(error.stack).toBeDefined();
    expect(error.stack).toContain('DomainError');
    expect(error.stack).toContain('msg');
  });
});
