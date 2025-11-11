/**
 * Entidad de dominio para las credenciales de inicio de sesión
 */
export interface LoginCredentials {
  /**
   * Email o nombre de usuario del usuario
   */
  emailOrUsername: string;

  /**
   * Contraseña del usuario
   */
  password: string;
}
