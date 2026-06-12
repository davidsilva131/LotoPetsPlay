import { describe, it, expect } from 'vitest';
import { Email } from '../Email';
import { InvalidEmailError } from '../../errors/InvalidEmailError';

describe('Email', () => {
  describe('parse', () => {
    it('crea email válido', () => {
      const email = Email.parse('test@example.com');

      expect(email.toString()).toBe('test@example.com');
    });

    it('normaliza a lowercase', () => {
      const email = Email.parse('Taylor@Gmail.COM');

      expect(email.toString()).toBe('taylor@gmail.com');
    });

    it('trimmea espacios', () => {
      const email = Email.parse('  user@test.com  ');

      expect(email.toString()).toBe('user@test.com');
    });

    it('lanza InvalidEmailError con email sin @', () => {
      expect(() => Email.parse('invalid')).toThrow(InvalidEmailError);
    });

    it('lanza InvalidEmailError con email sin dominio', () => {
      expect(() => Email.parse('test@')).toThrow(InvalidEmailError);
    });

    it('lanza InvalidEmailError con string vacío', () => {
      expect(() => Email.parse('')).toThrow(InvalidEmailError);
    });

    it('lanza InvalidEmailError con espacios en el medio', () => {
      expect(() => Email.parse('user @test.com')).toThrow(InvalidEmailError);
    });

    it('acepta subdominios', () => {
      const email = Email.parse('user@mail.example.com');

      expect(email.toString()).toBe('user@mail.example.com');
    });

    it('acepta plus addressing', () => {
      const email = Email.parse('user+tag@example.com');

      expect(email.toString()).toBe('user+tag@example.com');
    });
  });

  describe('equals', () => {
    it('retorna true para mismos emails', () => {
      const a = Email.parse('test@example.com');
      const b = Email.parse('test@example.com');

      expect(a.equals(b)).toBe(true);
    });

    it('retorna true para emails iguales con diferente caso', () => {
      const a = Email.parse('Test@Example.com');
      const b = Email.parse('test@example.com');

      expect(a.equals(b)).toBe(true);
    });

    it('retorna false para emails distintos', () => {
      const a = Email.parse('test@example.com');
      const b = Email.parse('other@example.com');

      expect(a.equals(b)).toBe(false);
    });
  });

  describe('toString', () => {
    it('retorna el email normalizado', () => {
      const email = Email.parse('  User@Test.COM  ');

      expect(email.toString()).toBe('user@test.com');
    });
  });
});
