'use client';

/**
 * Re-exportaci�n del contexto de timeout de sesi�n
 * 
 * Para mantener compatibilidad, se re-exporta desde el contexto.
 * Se recomienda usar directamente useSessionTimeoutContext del contexto.
 */
export { 
  useSessionTimeoutContext as useSessionTimeout,
  SESSION_CONFIG 
} from '@/lib/context/session-timeout-context';
