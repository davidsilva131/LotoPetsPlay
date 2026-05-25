import { z } from 'zod';
import { DocumentType } from '@/src/domain/entities';

/**
 * Función para sanitizar strings y prevenir XSS
 */
const sanitizeString = (str: string) => {
  return str
    .trim()
    .replace(/[<>"'&]/g, '') // Remover caracteres peligrosos
    .replace(/\s+/g, ' '); // Normalizar espacios
};

/**
 * Schema de validación para el formulario de registro con seguridad mejorada
 */
export const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(50, 'El nombre debe tener máximo 50 caracteres')
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo puede contener letras')
      .transform(sanitizeString)
      .refine((val) => val.length >= 2, 'El nombre es demasiado corto después de la validación'),

    lastName: z
      .string()
      .min(2, 'El apellido debe tener al menos 2 caracteres')
      .max(50, 'El apellido debe tener máximo 50 caracteres')
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El apellido solo puede contener letras')
      .transform(sanitizeString)
      .refine((val) => val.length >= 2, 'El apellido es demasiado corto después de la validación'),

    email: z
      .string()
      .min(1, 'El correo electrónico es requerido')
      .email('Ingresa un correo electrónico válido')
      .max(100, 'El correo electrónico debe tener máximo 100 caracteres')
      .toLowerCase()
      .trim()
      .refine(
        (email) => {
          // Validación adicional contra emails desechables o sospechosos
          const disposableEmailDomains = ['tempmail.com', 'throwaway.email', '10minutemail.com'];
          const domain = email.split('@')[1];
          return !disposableEmailDomains.includes(domain);
        },
        { message: 'No se permiten correos electrónicos desechables' },
      )
      .refine(
        (email) => {
          // Prevenir inyección SQL en email
          const sqlInjectionPattern =
            /('|(--)|;|\*|\bOR\b|\bAND\b|\bDROP\b|\bINSERT\b|\bDELETE\b|\bUPDATE\b)/i;
          return !sqlInjectionPattern.test(email);
        },
        { message: 'El correo electrónico contiene caracteres no permitidos' },
      ),

    phoneNumber: z
      .string()
      .min(10, 'El número de teléfono debe tener al menos 10 dígitos')
      .max(15, 'El número de teléfono debe tener máximo 15 dígitos')
      .regex(
        /^[0-9+\s-()]+$/,
        'El número de teléfono solo puede contener números y caracteres especiales (+, -, (), espacio)',
      )
      .transform((val) => val.replace(/\s/g, '')) // Remover espacios
      .refine((val) => val.replace(/[^0-9]/g, '').length >= 10, 'Debe tener al menos 10 dígitos'),

    documentType: z.nativeEnum(DocumentType, {
      message: 'Selecciona un tipo de documento válido',
    }),

    documentNumber: z
      .string()
      .min(5, 'El número de documento debe tener al menos 5 caracteres')
      .max(20, 'El número de documento debe tener máximo 20 caracteres')
      .regex(/^[a-zA-Z0-9]+$/, 'El número de documento solo puede contener letras y números')
      .transform((val) => val.trim().toUpperCase())
      .refine((val) => val.length >= 5, 'El número de documento es demasiado corto'),

    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(100, 'La contraseña debe tener máximo 100 caracteres')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/,
        'La contraseña debe contener al menos: 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial (@$!%*?&#)',
      )
      .refine(
        (password) => {
          // Prevenir contraseñas comunes
          const commonPasswords = ['Password123!', 'Admin123!', 'Qwerty123!', '12345678@'];
          return !commonPasswords.includes(password);
        },
        { message: 'Esta contraseña es demasiado común. Elige una más segura' },
      )
      .refine(
        (password) => {
          // No permitir secuencias obvias
          const sequences = ['12345', 'abcde', 'qwerty'];
          const lowerPassword = password.toLowerCase();
          return !sequences.some((seq) => lowerPassword.includes(seq));
        },
        { message: 'La contraseña no puede contener secuencias obvias' },
      ),

    confirmPassword: z.string().min(1, 'Debes confirmar tu contraseña'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

/**
 * Tipo inferido del schema de registro
 */
export type RegisterFormData = z.infer<typeof registerSchema>;
