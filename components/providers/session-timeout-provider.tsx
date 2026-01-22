'use client';

import { SessionTimeoutContextProvider } from '@/lib/context/session-timeout-context';
import { SessionTimeoutModal } from './session-timeout-modal';
import { SessionTimerIndicator } from './session-timer-indicator';

/**
 * Provider para el manejo de timeout de sesión
 * 
 * Incluye:
 * - Contexto compartido para el estado de la sesión
 * - Modal de advertencia cuando la sesión está por expirar
 * - Indicador flotante del tiempo restante (esquina inferior izquierda)
 */
export function SessionTimeoutProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionTimeoutContextProvider>
      {children}
      <SessionTimerIndicator />
      <SessionTimeoutModal />
    </SessionTimeoutContextProvider>
  );
}
