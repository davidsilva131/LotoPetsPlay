import { z } from 'zod';

/**
 * Schema de validación para el formulario de login de administrador.
 * Solo email (no username), con validación más estricta.
 */
export const adminLoginSchema = z.object({
  email: z
    .string()
    .min(1, 'El email es obligatorio')
    .max(255, 'El email es demasiado largo')
    .email('Ingresa un email válido')
    .trim()
    .refine(
      (value) => {
        // Prevenir inyección SQL
        const sqlInjectionPattern =
          /('|(--)|;|\*|\bOR\b|\bAND\b|\bDROP\b|\bINSERT\b|\bDELETE\b|\bUPDATE\b|\bSELECT\b)/i;
        return !sqlInjectionPattern.test(value);
      },
      { message: 'El valor contiene caracteres no permitidos' },
    ),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(128, 'La contraseña es demasiado larga')
    .refine(
      (password) => {
        // Prevenir inyección SQL en contraseña
        const sqlInjectionPattern = /('|(--)|;\bOR\b 1=1|\bAND\b 1=1)/i;
        return !sqlInjectionPattern.test(password);
      },
      { message: 'La contraseña contiene caracteres no permitidos' },
    ),
  captchaToken: z.string().min(1, 'La verificación captcha es obligatoria'),
});

/**
 * Schema para el paso 2: verificación TOTP.
 */
export const adminTotpSchema = z.object({
  code: z
    .string()
    .length(6, 'El código TOTP debe tener 6 dígitos')
    .regex(/^\d{6}$/, 'El código solo puede contener números'),
});

/**
 * Tipos inferidos de los schemas.
 */
export type AdminLoginFormData = z.infer<typeof adminLoginSchema>;
export type AdminTotpFormData = z.infer<typeof adminTotpSchema>;
