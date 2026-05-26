/**
 * Servicio de logging seguro para eventos de autenticaciÃ³n
 */

export enum AuthEventType {
  REGISTER_ATTEMPT = 'REGISTER_ATTEMPT',
  REGISTER_SUCCESS = 'REGISTER_SUCCESS',
  REGISTER_FAILED = 'REGISTER_FAILED',
  LOGIN_ATTEMPT = 'LOGIN_ATTEMPT',
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGOUT = 'LOGOUT',
  PASSWORD_RESET_REQUEST = 'PASSWORD_RESET_REQUEST',
  PASSWORD_RESET_COMPLETE = 'PASSWORD_RESET_COMPLETE',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
}

interface AuthLogData {
  eventType: AuthEventType;
  userId?: string;
  email?: string;
  success: boolean;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

class AuthLogger {
  /**
   * Registra un evento de autenticaciÃ³n
   * En producciÃ³n, esto deberÃ­a enviarse a un servicio de logging como Sentry, LogRocket, etc.
   */
  async log(data: AuthLogData): Promise<void> {
    const logEntry = {
      ...data,
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      // No incluir informaciÃ³n sensible como contraseÃ±as o tokens
    };

    // En desarrollo, log a consola
    if (process.env.NODE_ENV === 'development') {
      // Development logging placeholder
    }

    // En producciÃ³n, enviar a servicio de logging
    if (process.env.NODE_ENV === 'production') {
      try {
        // AquÃ­ integrarÃ­as con un servicio real de logging
        // Ejemplo: await fetch('/api/logs', { method: 'POST', body: JSON.stringify(logEntry) })

        // Por ahora, solo guardamos en localStorage para anÃ¡lisis
        this.saveToLocalStorage(logEntry);
      } catch {}
    }
  }

  /**
   * Guarda logs en localStorage (solo para desarrollo/debug)
   */
  private saveToLocalStorage(logEntry: AuthLogData): void {
    if (typeof window === 'undefined') return;

    try {
      const logs = JSON.parse(localStorage.getItem('auth_logs') || '[]');
      logs.push(logEntry);

      // Mantener solo los Ãºltimos 100 logs
      if (logs.length > 100) {
        logs.shift();
      }

      localStorage.setItem('auth_logs', JSON.stringify(logs));
    } catch {
      // Ignorar errores de localStorage
    }
  }

  /**
   * Obtiene emoji segÃºn el tipo de evento
   */
  private getEmojiForEvent(eventType: AuthEventType): string {
    const emojiMap: Record<AuthEventType, string> = {
      [AuthEventType.REGISTER_ATTEMPT]: 'ðŸ“',
      [AuthEventType.REGISTER_SUCCESS]: 'âœ…',
      [AuthEventType.REGISTER_FAILED]: 'âŒ',
      [AuthEventType.LOGIN_ATTEMPT]: 'ðŸ”‘',
      [AuthEventType.LOGIN_SUCCESS]: 'ðŸŽ‰',
      [AuthEventType.LOGIN_FAILED]: 'ðŸš«',
      [AuthEventType.LOGOUT]: 'ðŸ‘‹',
      [AuthEventType.PASSWORD_RESET_REQUEST]: 'ðŸ”„',
      [AuthEventType.PASSWORD_RESET_COMPLETE]: 'ðŸ”“',
      [AuthEventType.EMAIL_VERIFICATION]: 'ðŸ“§',
      [AuthEventType.RATE_LIMIT_EXCEEDED]: 'â±ï¸',
      [AuthEventType.SUSPICIOUS_ACTIVITY]: 'âš ï¸',
    };
    return emojiMap[eventType] || 'ðŸ“‹';
  }

  /**
   * Registra actividad sospechosa
   */
  async logSuspiciousActivity(details: {
    email?: string;
    userId?: string;
    reason: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await this.log({
      eventType: AuthEventType.SUSPICIOUS_ACTIVITY,
      email: details.email,
      userId: details.userId,
      success: false,
      errorMessage: details.reason,
      metadata: details.metadata,
    });
  }

  /**
   * Obtiene todos los logs (solo para desarrollo)
   */
  getLogs(): AuthLogData[] {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('auth_logs') || '[]');
    } catch {
      return [];
    }
  }

  /**
   * Limpia todos los logs
   */
  clearLogs(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('auth_logs');
  }
}

// Singleton
export const authLogger = new AuthLogger();
