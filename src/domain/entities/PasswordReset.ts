/**
 * Entidad para solicitud de reset de contraseña
 */
export interface PasswordResetRequest {
  email: string;
}

/**
 * Entidad para establecer nueva contraseña
 */
export interface PasswordResetData {
  password: string;
  confirmPassword: string;
}
