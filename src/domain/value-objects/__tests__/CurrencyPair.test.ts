import { describe, it, expect } from 'vitest';
import { CurrencyPair } from '../CurrencyPair';

describe('CurrencyPair', () => {
  describe('of', () => {
    it('crea par con montos USD y VES', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(pair.usd).toBe(100);
      expect(pair.ves).toBe(5000);
    });

    it('lanza error si montos son negativos', () => {
      expect(() => CurrencyPair.of(-1, 0)).toThrow();
      expect(() => CurrencyPair.of(0, -1)).toThrow();
    });
  });

  describe('toUsd', () => {
    it('convierte par a USD equivalente', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(pair.toUsd(50)).toBe(200);
    });

    it('lanza error si rate es menor o igual a cero', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(() => pair.toUsd(0)).toThrow();
      expect(() => pair.toUsd(-5)).toThrow();
    });
  });

  describe('toVes', () => {
    it('convierte par a VES equivalente', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(pair.toVes(50)).toBe(10000);
    });
  });

  describe('shareToCurrency', () => {
    it('convierte share en USD a USD', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(pair.shareToCurrency(500, 'USD', 50)).toBe(500);
    });

    it('convierte share en USD a VES', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(pair.shareToCurrency(500, 'VES', 50)).toBe(25000);
    });

    it('lanza error si moneda es invalida', () => {
      const pair = CurrencyPair.of(100, 5000);

      expect(() => pair.shareToCurrency(500, 'EUR' as 'USD', 50)).toThrow();
    });
  });
});
