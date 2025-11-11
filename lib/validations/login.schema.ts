import { z } from 'zod'

/**
 * Schema de validación para el formulario de inicio de sesión
 */
export const loginSchema = z.object({
  emailOrUsername: z
    .string()
    .min(3, 'Debe tener al menos 3 caracteres')
    .max(100, 'Debe tener máximo 100 caracteres')
    .refine(
      (value) => {
        // Validar que sea un email válido o un username válido
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        const usernameRegex = /^[a-zA-Z0-9_-]{3,}$/
        return emailRegex.test(value) || usernameRegex.test(value)
      },
      {
        message: 'Ingresa un email o nombre de usuario válido',
      }
    ),
  password: z
    .string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .max(100, 'La contraseña debe tener máximo 100 caracteres'),
})

/**
 * Tipo inferido del schema de login
 */
export type LoginFormData = z.infer<typeof loginSchema>
