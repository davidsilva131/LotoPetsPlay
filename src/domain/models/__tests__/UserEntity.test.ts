import { describe, it, expect } from 'vitest';
import { UserEntity } from '../UserEntity';
import { Email } from '../../value-objects/Email';
import { Currency } from '../../value-objects/Currency';
import { InvalidDisplayNameError } from '../../errors/InvalidDisplayNameError';
import { InvalidDocumentNumberError } from '../../errors/InvalidDocumentNumberError';
import { InsufficientBalanceError } from '../../errors/InsufficientBalanceError';

function makeValidUser(overrides?: Partial<Parameters<typeof UserEntity.of>[0]>) {
  return UserEntity.of({
    id: 'user-1',
    email: 'test@example.com',
    displayName: 'John Doe',
    balance: 100,
    balanceCurrency: 'USD',
    documentType: 'CC',
    documentNumber: '12345678',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  });
}

describe('UserEntity', () => {
  describe('of (factory)', () => {
    it('crea entidad válida con datos correctos', () => {
      const user = makeValidUser();

      expect(user.id).toBe('user-1');
      expect(user.email.toString()).toBe('test@example.com');
      expect(user.displayName).toBe('John Doe');
      expect(user.balance.amount).toBe(100);
    });

    it('lanza InvalidDisplayNameError si displayName < 2 chars', () => {
      expect(() => makeValidUser({ displayName: 'A' })).toThrow(InvalidDisplayNameError);
    });

    it('lanza InvalidDocumentNumberError si documentNumber < 4 chars', () => {
      expect(() => makeValidUser({ documentNumber: '123' })).toThrow(InvalidDocumentNumberError);
    });
  });

  describe('canPlaceBet', () => {
    it('retorna true si balance suficiente y mismo código', () => {
      const user = makeValidUser({ balance: 100 });

      expect(user.canPlaceBet(Currency.of(50, 'USD'))).toBe(true);
    });

    it('retorna true si balance exacto', () => {
      const user = makeValidUser({ balance: 100 });

      expect(user.canPlaceBet(Currency.of(100, 'USD'))).toBe(true);
    });

    it('retorna false si balance insuficiente', () => {
      const user = makeValidUser({ balance: 50 });

      expect(user.canPlaceBet(Currency.of(100, 'USD'))).toBe(false);
    });

    it('retorna false si currency codes distintos', () => {
      const user = makeValidUser({ balance: 100, balanceCurrency: 'USD' });

      expect(user.canPlaceBet(Currency.of(50, 'VES'))).toBe(false);
    });
  });

  describe('deductBetAmount', () => {
    it('retorna nueva instancia con balance descontado', () => {
      const user = makeValidUser({ balance: 100 });
      const updated = user.deductBetAmount(Currency.of(30, 'USD'));

      expect(updated.balance.amount).toBe(70);
      expect(updated.id).toBe(user.id);
    });

    it('no muta la instancia original', () => {
      const user = makeValidUser({ balance: 100 });

      user.deductBetAmount(Currency.of(30, 'USD'));

      expect(user.balance.amount).toBe(100);
    });

    it('lanza InsufficientBalanceError si no alcanza', () => {
      const user = makeValidUser({ balance: 30 });

      expect(() => user.deductBetAmount(Currency.of(100, 'USD'))).toThrow(InsufficientBalanceError);
    });

    it('lanza InsufficientBalanceError si currency codes distintos', () => {
      const user = makeValidUser({ balance: 100, balanceCurrency: 'USD' });

      expect(() => user.deductBetAmount(Currency.of(50, 'VES'))).toThrow();
    });
  });

  describe('fromPersistence', () => {
    it('crea entidad desde datos de DB', () => {
      const user = UserEntity.fromPersistence({
        id: 'user-1',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        phoneNumber: '1234567890',
        documentType: 'CC',
        documentNumber: '12345678',
        createdAt: new Date('2026-01-01'),
        balance: 100,
        balance_ves: 3500,
      });

      expect(user.id).toBe('user-1');
      expect(user.email.toString()).toBe('test@example.com');
      expect(user.displayName).toBe('John Doe');
    });
  });

  describe('toInterface', () => {
    it('retorna shape compatible con interface User', () => {
      const user = makeValidUser();
      const iface = user.toInterface();

      expect(iface.id).toBe(user.id);
      expect(iface.email).toBe('test@example.com');
      expect(iface.firstName).toBeDefined();
      expect(iface.lastName).toBeDefined();
      expect(iface.balance).toBe(100);
    });
  });
});
