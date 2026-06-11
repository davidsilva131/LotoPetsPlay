import { describe, it, expect } from 'vitest';
import { loginSchema } from '@/lib/validations/login.schema';

describe('loginSchema', () => {
  it('acepta un email válido', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: 'jane@example.com',
      password: 'SuperSecret1!',
    });

    expect(result.success).toBe(true);
  });

  it('acepta un username válido (sin email)', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: 'jane_doe-99',
      password: 'SuperSecret1!',
    });

    expect(result.success).toBe(true);
  });

  it('rechaza un emailOrUsername con formato inválido', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: 'bad value',
      password: 'SuperSecret1!',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('Ingresa un email o nombre de usuario válido');
    }
  });

  it('rechaza emailOrUsername más corto que 3 caracteres', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: 'ab',
      password: 'SuperSecret1!',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('Debe tener al menos 3 caracteres');
    }
  });

  it('rechaza password más corta que 8 caracteres', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: 'jane@example.com',
      password: 'short',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('La contraseña debe tener al menos 8 caracteres');
    }
  });

  it('rechaza emailOrUsername con patrón de inyección SQL', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: "jane'; DROP TABLE users--",
      password: 'SuperSecret1!',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('El valor contiene caracteres no permitidos');
    }
  });

  it('rechaza password con patrón de inyección SQL', () => {
    const result = loginSchema.safeParse({
      emailOrUsername: 'jane@example.com',
      password: "secret' OR 1=1",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('La contraseña contiene caracteres no permitidos');
    }
  });
});
