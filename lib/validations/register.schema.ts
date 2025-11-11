import { z } from 'zod'
import { DocumentType } from '@/src/domain/entities'

/**
 * Schema de validación para el formulario de registro
 */
export const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(50, 'El nombre debe tener máximo 50 caracteres')
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo puede contener letras'),

    lastName: z
      .string()
      .min(2, 'El apellido debe tener al menos 2 caracteres')
      .max(50, 'El apellido debe tener máximo 50 caracteres')
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El apellido solo puede contener letras'),

    email: z
      .string()
      .min(1, 'El correo electrónico es requerido')
      .email('Ingresa un correo electrónico válido')
      .max(100, 'El correo electrónico debe tener máximo 100 caracteres'),

    phoneNumber: z
      .string()
      .min(10, 'El número de teléfono debe tener al menos 10 dígitos')
      .max(15, 'El número de teléfono debe tener máximo 15 dígitos')
      .regex(/^[0-9+\s-()]+$/, 'El número de teléfono solo puede contener números y caracteres especiales (+, -, (), espacio)'),

    documentType: z.nativeEnum(DocumentType, {
      message: 'Selecciona un tipo de documento',
    }),

    documentNumber: z
      .string()
      .min(5, 'El número de documento debe tener al menos 5 caracteres')
      .max(20, 'El número de documento debe tener máximo 20 caracteres')
      .regex(/^[a-zA-Z0-9]+$/, 'El número de documento solo puede contener letras y números'),

    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(100, 'La contraseña debe tener máximo 100 caracteres')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'La contraseña debe contener al menos una mayúscula, una minúscula y un número'
      ),

    confirmPassword: z
      .string()
      .min(1, 'Debes confirmar tu contraseña'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  })

/**
 * Tipo inferido del schema de registro
 */
export type RegisterFormData = z.infer<typeof registerSchema>
