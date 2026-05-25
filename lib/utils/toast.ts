import { toast } from 'sonner';

/**
 * Utilidades para mostrar notificaciones toast en la aplicación
 */

export const showToast = {
  /**
   * Toast de éxito
   */
  success: (title: string, description?: string) => {
    toast.success(title, {
      description,
      duration: 4000,
    });
  },

  /**
   * Toast de error
   */
  error: (title: string, description?: string) => {
    toast.error(title, {
      description,
      duration: 5000,
    });
  },

  /**
   * Toast de advertencia
   */
  warning: (title: string, description?: string) => {
    toast.warning(title, {
      description,
      duration: 4000,
    });
  },

  /**
   * Toast de información
   */
  info: (title: string, description?: string) => {
    toast.info(title, {
      description,
      duration: 4000,
    });
  },

  /**
   * Toast personalizado con loading
   */
  loading: (title: string, description?: string) => {
    return toast.loading(title, {
      description,
    });
  },

  /**
   * Toast de promesa (maneja loading, success y error automáticamente)
   */
  promise: <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: unknown) => string);
    },
  ) => {
    return toast.promise(promise, messages);
  },

  /**
   * Cerrar un toast específico
   */
  dismiss: (toastId?: string | number) => {
    toast.dismiss(toastId);
  },

  /**
   * Toast de registro exitoso
   */
  registerSuccess: (userName: string) => {
    toast.success('¡Registro exitoso!', {
      description: `Bienvenido ${userName}. Por favor, verifica tu correo electrónico para activar tu cuenta.`,
      duration: 6000,
    });
  },

  /**
   * Toast de login exitoso
   */
  loginSuccess: (userName: string) => {
    toast.success('¡Bienvenido!', {
      description: `Hola ${userName}, has iniciado sesión exitosamente.`,
      duration: 4000,
    });
  },

  /**
   * Toast de error de autenticación
   */
  authError: (message: string) => {
    toast.error('Error de autenticación', {
      description: message,
      duration: 5000,
    });
  },

  /**
   * Toast de validación de formulario
   */
  validationError: (message: string = 'Por favor, verifica los datos ingresados') => {
    toast.error('Error de validación', {
      description: message,
      duration: 4000,
    });
  },

  /**
   * Toast de sesión expirada
   */
  sessionExpired: () => {
    toast.warning('Sesión expirada', {
      description: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
      duration: 5000,
    });
  },

  /**
   * Toast de email de verificación enviado
   */
  verificationEmailSent: () => {
    toast.success('Email de verificación enviado', {
      description: 'Revisa tu bandeja de entrada y sigue las instrucciones.',
      duration: 5000,
    });
  },

  /**
   * Toast de email no confirmado
   */
  emailNotConfirmed: () => {
    toast.warning('Email no confirmado', {
      description:
        'Debes confirmar tu email antes de iniciar sesión. Revisa tu bandeja de entrada.',
      duration: 6000,
    });
  },

  /**
   * Toast de contraseña actualizada
   */
  passwordUpdated: () => {
    toast.success('Contraseña actualizada', {
      description: 'Tu contraseña ha sido cambiada exitosamente.',
      duration: 4000,
    });
  },

  /**
   * Toast de perfil actualizado
   */
  profileUpdated: () => {
    toast.success('Perfil actualizado', {
      description: 'Tus datos han sido guardados correctamente.',
      duration: 4000,
    });
  },

  /**
   * Toast de operación exitosa genérica
   */
  operationSuccess: (operation: string) => {
    toast.success('Operación exitosa', {
      description: operation,
      duration: 4000,
    });
  },

  /**
   * Toast de red/conexión
   */
  networkError: () => {
    toast.error('Error de conexión', {
      description: 'No se pudo conectar con el servidor. Verifica tu conexión a internet.',
      duration: 5000,
    });
  },
};
