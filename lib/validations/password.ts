import { z } from 'zod';

const commonPasswords = ['Password123!', 'Admin123!', 'Qwerty123!', '12345678@'];

const sequences = ['12345', 'abcde', 'qwerty'];

export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(100, 'La contraseña debe tener máximo 100 caracteres')
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#.])/,
    'La contraseña debe contener al menos: 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial (@$!%*?&#.)',
  )
  .refine((password) => !commonPasswords.includes(password), {
    message: 'Esta contraseña es demasiado común. Elige una más segura',
  })
  .refine(
    (password) => {
      const lowerPassword = password.toLowerCase();
      return !sequences.some((seq) => lowerPassword.includes(seq));
    },
    { message: 'La contraseña no puede contener secuencias obvias' },
  );
