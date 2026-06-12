import { describe, it, expect } from 'vitest';
import { Password } from '../Password';
import { WeakPasswordError } from '../../errors/WeakPasswordError';

describe('Password', () => {
  describe('fromRaw', () => {
    it('crea password válida con todos los requisitos', () => {
      const pw = Password.fromRaw('Abcdef1!');

      expect(pw).toBeDefined();
      expect(pw.isStrong()).toBe(true);
    });

    it('lanza WeakPasswordError si es muy corta', () => {
      expect(() => Password.fromRaw('Ab1!')).toThrow(WeakPasswordError);
    });

    it('lanza WeakPasswordError sin mayúscula', () => {
      expect(() => Password.fromRaw('abcdef1!')).toThrow(WeakPasswordError);
    });

    it('lanza WeakPasswordError sin minúscula', () => {
      expect(() => Password.fromRaw('ABCDEF1!')).toThrow(WeakPasswordError);
    });

    it('lanza WeakPasswordError sin número', () => {
      expect(() => Password.fromRaw('Abcdefg!')).toThrow(WeakPasswordError);
    });

    it('lanza WeakPasswordError sin carácter especial', () => {
      expect(() => Password.fromRaw('Abcdefg1')).toThrow(WeakPasswordError);
    });

    it('acepta caracteres especiales variados', () => {
      const specials = ['Abcdef1@', 'Abcdef1#', 'Abcdef1$', 'Abcdef1!', 'Abcdef1%'];

      for (const pw of specials) {
        expect(() => Password.fromRaw(pw)).not.toThrow();
      }
    });
  });

  describe('hashed', () => {
    it('crea password desde hash existente', () => {
      const pw = Password.hashed('hashed-value-123');

      expect(pw).toBeDefined();
    });
  });

  describe('isStrong', () => {
    it('retorna true para password fuerte', () => {
      const pw = Password.fromRaw('MyStr0ng!Pass');

      expect(pw.isStrong()).toBe(true);
    });

    it('retorna false para password creada con hashed (sin validación)', () => {
      const pw = Password.hashed('any-hash');

      expect(pw.isStrong()).toBe(false);
    });
  });

  describe('toHash', () => {
    it('retorna el hash si fue creada con hashed', () => {
      const pw = Password.hashed('my-hash-value');

      expect(pw.toHash()).toBe('my-hash-value');
    });

    it('retorna undefined si fue creada desde raw', () => {
      const pw = Password.fromRaw('Abcdef1!');

      expect(pw.toHash()).toBeUndefined();
    });
  });
});
