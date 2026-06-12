/**
 * Tipos de documento de identidad disponibles
 */
export enum DocumentType {
  CC = 'CC', // Cédula de Ciudadanía
  TI = 'TI', // Tarjeta de Identidad
  CE = 'CE', // Cédula de Extranjería
  PP = 'PP', // Pasaporte
}

/**
 * @deprecated Movido a @/application/dto/auth/register-data.dto
 * Mantener solo hasta que se migren todos los imports.
 */
export type { RegisterDataDTO as RegisterData } from '@/application/dto/auth/register-data.dto';
