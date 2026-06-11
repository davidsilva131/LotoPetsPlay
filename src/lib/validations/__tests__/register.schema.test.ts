import { describe, it, expect } from 'vitest';
import { registerSchema } from '@/lib/validations/register.schema';
import { DocumentType } from '@/src/domain/entities/RegisterData';

describe('registerSchema', () => {
  it('acepta datos válidos con email y contraseñas coincidentes', () => {
    const result = registerSchema.safeParse({
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan@example.com',
      phoneNumber: '+573001234567',
      documentType: DocumentType.CC,
      documentNumber: '1234567890',
      password: 'SuperSecret1!',
      confirmPassword: 'SuperSecret1!',
      isAdult: true,
    });

    expect(result.success).toBe(true);
  });

  it('rechaza cuando password y confirmPassword no coinciden', () => {
    const result = registerSchema.safeParse({
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan@example.com',
      phoneNumber: '+573001234567',
      documentType: DocumentType.CC,
      documentNumber: '1234567890',
      password: 'SuperSecret1!',
      confirmPassword: 'DifferentSecret1!',
      isAdult: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('Las contraseñas no coinciden');
    }
  });

  it('rechaza contraseña débil (sin mayúscula, número o carácter especial)', () => {
    const result = registerSchema.safeParse({
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan@example.com',
      phoneNumber: '+573001234567',
      documentType: DocumentType.CC,
      documentNumber: '1234567890',
      password: 'weakpassword',
      confirmPassword: 'weakpassword',
      isAdult: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes('mayúscula'))).toBe(true);
    }
  });

  it('rechaza email de dominio desechable', () => {
    const result = registerSchema.safeParse({
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'trash@tempmail.com',
      phoneNumber: '+573001234567',
      documentType: DocumentType.CC,
      documentNumber: '1234567890',
      password: 'SuperSecret1!',
      confirmPassword: 'SuperSecret1!',
      isAdult: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('No se permiten correos electrónicos desechables');
    }
  });

  it('rechaza cuando isAdult es false', () => {
    const result = registerSchema.safeParse({
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan@example.com',
      phoneNumber: '+573001234567',
      documentType: DocumentType.CC,
      documentNumber: '1234567890',
      password: 'SuperSecret1!',
      confirmPassword: 'SuperSecret1!',
      isAdult: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('Debes confirmar que eres mayor de 18 años para registrarte');
    }
  });

  it('rechaza email con formato inválido', () => {
    const result = registerSchema.safeParse({
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'not-an-email',
      phoneNumber: '+573001234567',
      documentType: DocumentType.CC,
      documentNumber: '1234567890',
      password: 'SuperSecret1!',
      confirmPassword: 'SuperSecret1!',
      isAdult: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain('Ingresa un correo electrónico válido');
    }
  });
});
