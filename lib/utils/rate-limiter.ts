/**
 * Rate Limiter para prevenir abusos y ataques de fuerza bruta
 */

interface RateLimitStore {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private store = new Map<string, RateLimitStore>();

  /**
   * Verifica si una IP o identificador ha excedido el límite de intentos
   * @param identifier - IP o identificador único del cliente
   * @param maxAttempts - Número máximo de intentos permitidos
   * @param windowMs - Ventana de tiempo en milisegundos
   * @returns true si está dentro del límite, false si lo excedió
   */
  check(identifier: string, maxAttempts: number = 5, windowMs: number = 15 * 60 * 1000): boolean {
    const now = Date.now();
    const record = this.store.get(identifier);

    // Si no hay registro o el tiempo de reseteo ha pasado, crear nuevo
    if (!record || now > record.resetTime) {
      this.store.set(identifier, {
        count: 1,
        resetTime: now + windowMs,
      });
      return true;
    }

    // Si ya excedió el límite
    if (record.count >= maxAttempts) {
      return false;
    }

    // Incrementar el contador
    record.count++;
    this.store.set(identifier, record);
    return true;
  }

  /**
   * Obtiene el tiempo restante para resetear el límite
   * @param identifier - IP o identificador único del cliente
   * @returns Tiempo en segundos hasta el reset, o 0 si no hay límite activo
   */
  getResetTime(identifier: string): number {
    const record = this.store.get(identifier);
    if (!record) return 0;

    const now = Date.now();
    const remainingMs = record.resetTime - now;
    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  }

  /**
   * Resetea el contador para un identificador específico
   * @param identifier - IP o identificador único del cliente
   */
  reset(identifier: string): void {
    this.store.delete(identifier);
  }

  /**
   * Limpia registros expirados (ejecutar periódicamente)
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.store.entries()) {
      if (now > record.resetTime) {
        this.store.delete(key);
      }
    }
  }
}

// Singleton para uso global
export const rateLimiter = new RateLimiter();

// Limpiar registros expirados cada 10 minutos
if (typeof window !== 'undefined') {
  setInterval(() => rateLimiter.cleanup(), 10 * 60 * 1000);
}

/**
 * Helper para obtener un identificador único del cliente
 * En producción, considera usar la IP real del servidor
 */
export function getClientIdentifier(): string {
  if (typeof window === 'undefined') return 'server';

  // En desarrollo, usar localStorage como identificador
  let clientId = localStorage.getItem('client_id');
  if (!clientId) {
    clientId = `client_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    localStorage.setItem('client_id', clientId);
  }
  return clientId;
}
