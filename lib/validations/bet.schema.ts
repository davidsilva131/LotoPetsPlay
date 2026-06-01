import { z } from 'zod';

export const multipleBetItemSchema = z.object({
  animalNumber: z.string().min(1, 'Animal requerido'),
  animalName: z.string().min(1, 'Nombre del animal requerido'),
  betAmount: z.number().positive('El monto debe ser mayor a 0'),
});

export const placeMultipleBetsSchema = z.object({
  roundId: z.string().uuid('ID de ronda inválido'),
  bets: z.array(multipleBetItemSchema).min(1, 'Debes seleccionar al menos un animal'),
});
