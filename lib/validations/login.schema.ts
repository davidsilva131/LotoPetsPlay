import { z } from 'zod';

/**
 * Schema de validación para el formulario de inicio de sesión con seguridad mejorada
 */
export const loginSchema = z.object({
  emailOrUsername: z
    .string()
    .min(3, 'Debe tener al menos 3 caracteres')
    .max(100, 'Debe tener máximo 100 caracteres')
    .trim()
    .refine(
      (value) => {
        // Prevenir inyección SQL
        const sqlInjectionPattern =
          /('|(--)|;|\*|\bOR\b|\bAND\b|\bDROP\b|\bINSERT\b|\bDELETE\b|\bUPDATE\b|\bSELECT\b)/i;
        return !sqlInjectionPattern.test(value);
      },
      { message: 'El valor contiene caracteres no permitidos' },
    )
    .refine(
      (value) => {
        // Validar que sea un email válido o un username válido
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const usernameRegex = /^[a-zA-Z0-9_-]{3,}$/;
        return emailRegex.test(value) || usernameRegex.test(value);
      },
      {
        message: 'Ingresa un email o nombre de usuario válido',
      },
    ),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(100, 'La contraseña debe tener máximo 100 caracteres')
    .refine(
      (password) => {
        // Prevenir inyección SQL en contraseña
        const sqlInjectionPattern = /('|(--)|;|\bOR\b 1=1|\bAND\b 1=1)/i;
        return !sqlInjectionPattern.test(password);
      },
      { message: 'La contraseña contiene caracteres no permitidos' },
    ),
});

/**
 * Tipo inferido del schema de login
 */
export type LoginFormData = z.infer<typeof loginSchema>;
