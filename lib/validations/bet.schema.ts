import { z } from 'zod';

export const multipleBetItemSchema = z.object({
  animalNumber: z.string().min(1, 'Animal requerido'),
  animalName: z.string().min(1, 'Nombre del animal requerido'),
  betAmount: z.number().positive('El monto debe ser mayor a 0'),
});

export const placeBetSchema = z.object({
  roundId: z.string().uuid('ID de ronda inválido'),
  animalNumber: z.string().min(1, 'Animal requerido'),
  animalName: z.string().min(1, 'Nombre del animal requerido'),
  betAmount: z.number().positive('El monto debe ser mayor a 0'),
  currency: z.enum(['USD', 'VES']).default('USD'),
});

export const placeMultipleBetsSchema = z.object({
  roundId: z.string().uuid('ID de ronda inválido'),
  bets: z.array(multipleBetItemSchema).min(1, 'Debes seleccionar al menos un animal'),
  currency: z.enum(['USD', 'VES']).default('USD'),
});

export const betHistoryFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  animal: z.string().optional(),
  isWinner: z.enum(['true', 'false']).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  minAmount: z.coerce.number().positive().optional(),
  maxAmount: z.coerce.number().positive().optional(),
});
