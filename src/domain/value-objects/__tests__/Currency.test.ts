import { describe, it, expect } from 'vitest';
import { Currency } from '../Currency';
import { NegativeAmountError } from '../../errors/NegativeAmountError';
import { InvalidAmountError } from '../../errors/InvalidAmountError';
import { CurrencyMismatchError } from '../../errors/CurrencyMismatchError';

describe('Currency', () => {
  describe('of', () => {
    it('crea instancia válida con amount y code', () => {
      const c = Currency.of(100, 'USD');

      expect(c.amount).toBe(100);
      expect(c.code).toBe('USD');
    });

    it('redondea a 2 decimales', () => {
      const c = Currency.of(10.005, 'USD');

      expect(c.amount).toBe(10.01);
    });

    it('acepta amount 0', () => {
      const c = Currency.of(0, 'VES');

      expect(c.amount).toBe(0);
    });

    it('lanza NegativeAmountError con amount negativo', () => {
      expect(() => Currency.of(-100, 'USD')).toThrow(NegativeAmountError);
    });

    it('lanza InvalidAmountError con Infinity', () => {
      expect(() => Currency.of(Infinity, 'USD')).toThrow(InvalidAmountError);
    });

    it('lanza InvalidAmountError con NaN', () => {
      expect(() => Currency.of(NaN, 'USD')).toThrow(InvalidAmountError);
    });
  });

  describe('add', () => {
    it('suma dos currencies del mismo código', () => {
      const a = Currency.of(100, 'USD');
      const b = Currency.of(50, 'USD');
      const result = a.add(b);

      expect(result.amount).toBe(150);
      expect(result.code).toBe('USD');
    });

    it('lanza CurrencyMismatchError con códigos distintos', () => {
      const usd = Currency.of(100, 'USD');
      const ves = Currency.of(50, 'VES');

      expect(() => usd.add(ves)).toThrow(CurrencyMismatchError);
    });

    it('no muta la instancia original', () => {
      const a = Currency.of(100, 'USD');
      const b = Currency.of(50, 'USD');

      a.add(b);

      expect(a.amount).toBe(100);
    });
  });

  describe('subtract', () => {
    it('resta dos currencies del mismo código', () => {
      const a = Currency.of(100, 'USD');
      const b = Currency.of(30, 'USD');
      const result = a.subtract(b);

      expect(result.amount).toBe(70);
    });

    it('lanza CurrencyMismatchError con códigos distintos', () => {
      const usd = Currency.of(100, 'USD');
      const ves = Currency.of(50, 'VES');

      expect(() => usd.subtract(ves)).toThrow(CurrencyMismatchError);
    });

    it('lanza NegativeAmountError si resultado es negativo', () => {
      const a = Currency.of(30, 'USD');
      const b = Currency.of(100, 'USD');

      expect(() => a.subtract(b)).toThrow(NegativeAmountError);
    });
  });

  describe('toCents', () => {
    it('convierte a centavos', () => {
      const c = Currency.of(10.5, 'USD');

      expect(c.toCents()).toBe(1050);
    });

    it('redondea correctamente', () => {
      const c = Currency.of(10.005, 'USD');

      expect(c.toCents()).toBe(1001);
    });
  });

  describe('equals', () => {
    it('retorna true para mismos valores', () => {
      const a = Currency.of(100, 'USD');
      const b = Currency.of(100, 'USD');

      expect(a.equals(b)).toBe(true);
    });

    it('retorna false para montos distintos', () => {
      const a = Currency.of(100, 'USD');
      const b = Currency.of(200, 'USD');

      expect(a.equals(b)).toBe(false);
    });

    it('retorna false para códigos distintos', () => {
      const a = Currency.of(100, 'USD');
      const b = Currency.of(100, 'VES');

      expect(a.equals(b)).toBe(false);
    });
  });

  describe('toString', () => {
    it('retorna formato legible', () => {
      const c = Currency.of(100, 'USD');

      expect(c.toString()).toBe('100 USD');
    });
  });
});
