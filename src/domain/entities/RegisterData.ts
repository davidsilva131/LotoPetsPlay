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
 * Entidad de dominio para los datos de registro de usuario
 */
export interface RegisterData {
  /**
   * Nombres del usuario
   */
  firstName: string;

  /**
   * Apellidos del usuario
   */
  lastName: string;

  /**
   * Correo electrónico del usuario
   */
  email: string;

  /**
   * Número de teléfono del usuario
   */
  phoneNumber: string;

  /**
   * Tipo de documento de identidad
   */
  documentType: DocumentType;

  /**
   * Número de documento de identidad
   */
  documentNumber: string;

  /**
   * Contraseña del usuario
   */
  password: string;

  /**
   * Confirmación de la contraseña
   */
  confirmPassword: string;

  /**
   * Confirmación de ser mayor de edad (18+)
   */
  isAdult: boolean;
}
