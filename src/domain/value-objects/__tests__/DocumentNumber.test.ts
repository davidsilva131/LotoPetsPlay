import { describe, it, expect } from 'vitest';
import { DocumentNumber } from '../DocumentNumber';
import { InvalidDocumentNumberError } from '../../errors/InvalidDocumentNumberError';

describe('DocumentNumber', () => {
  describe('of', () => {
    it('crea documento válido con CC', () => {
      const doc = DocumentNumber.of('12345678', 'CC');

      expect(doc.value).toBe('12345678');
      expect(doc.type).toBe('CC');
    });

    it('crea documento válido con PASSPORT', () => {
      const doc = DocumentNumber.of('AB123456', 'PASSPORT');

      expect(doc.value).toBe('AB123456');
    });

    it('normaliza a uppercase', () => {
      const doc = DocumentNumber.of('abc123', 'CE');

      expect(doc.value).toBe('ABC123');
    });

    it('trimmea espacios', () => {
      const doc = DocumentNumber.of('  123456  ', 'CC');

      expect(doc.value).toBe('123456');
    });

    it('lanza InvalidDocumentNumberError si CC tiene menos de 4 chars', () => {
      expect(() => DocumentNumber.of('123', 'CC')).toThrow(InvalidDocumentNumberError);
    });

    it('lanza InvalidDocumentNumberError si CE tiene menos de 4 chars', () => {
      expect(() => DocumentNumber.of('12', 'CE')).toThrow(InvalidDocumentNumberError);
    });

    it('lanza InvalidDocumentNumberError si TI tiene menos de 4 chars', () => {
      expect(() => DocumentNumber.of('1', 'TI')).toThrow(InvalidDocumentNumberError);
    });

    it('lanza InvalidDocumentNumberError si PASSPORT tiene menos de 6 chars', () => {
      expect(() => DocumentNumber.of('AB12', 'PASSPORT')).toThrow(InvalidDocumentNumberError);
    });

    it('acepta exactamente 4 chars para CC', () => {
      expect(() => DocumentNumber.of('1234', 'CC')).not.toThrow();
    });

    it('acepta exactamente 6 chars para PASSPORT', () => {
      expect(() => DocumentNumber.of('AB1234', 'PASSPORT')).not.toThrow();
    });
  });

  describe('equals', () => {
    it('retorna true para mismo valor y tipo', () => {
      const a = DocumentNumber.of('12345678', 'CC');
      const b = DocumentNumber.of('12345678', 'CC');

      expect(a.equals(b)).toBe(true);
    });

    it('retorna false para tipo distinto', () => {
      const a = DocumentNumber.of('12345678', 'CC');
      const b = DocumentNumber.of('12345678', 'CE');

      expect(a.equals(b)).toBe(false);
    });

    it('retorna false para valor distinto', () => {
      const a = DocumentNumber.of('12345678', 'CC');
      const b = DocumentNumber.of('87654321', 'CC');

      expect(a.equals(b)).toBe(false);
    });
  });
});
