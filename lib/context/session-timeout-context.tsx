'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useState,
  type ReactNode,
} from 'react';
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase } from '@/src/infrastructure/config/supabase';

// Configuración de tiempos (en milisegundos)
export const SESSION_CONFIG = {
  // Tiempo total de sesión: 30 minutos (para referencia visual)
  SESSION_DURATION: 30 * 60 * 1000,
  // Tiempo de advertencia antes del cierre: 5 minutos
  WARNING_TIME: 5 * 60 * 1000,
  // Intervalo de actualización del contador: 1 segundo
  TICK_INTERVAL: 1000,
} as const;

interface SessionTimeoutContextValue {
  /** Tiempo restante en milisegundos */
  timeRemaining: number;
  /** Si el modal de advertencia debe mostrarse */
  showWarning: boolean;
  /** Extiende la sesión renovando el token */
  extendSession: () => Promise<boolean>;
  /** Cierra el modal de advertencia sin extender (se cerrará sesión cuando expire) */
  dismissWarning: () => void;
  /** Abre el modal de advertencia manualmente */
  openWarning: () => void;
  /** Formatea el tiempo restante como "MM:SS" */
  formattedTime: string;
  /** Si está en proceso de extender la sesión */
  isExtending: boolean;
  /** Cierra la sesión inmediatamente (acción expuesta para el modal) */
  logout: () => Promise<void>;
}

const SessionTimeoutContext = createContext<SessionTimeoutContextValue | null>(null);

function getSessionStartTime(): number | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem('session_start_time');
  if (!stored) return null;
  const parsed = parseInt(stored, 10);
  return isNaN(parsed) ? null : parsed;
}

function getTimeRemaining(): number {
  const startTime = getSessionStartTime();
  if (!startTime) return SESSION_CONFIG.SESSION_DURATION;
  const elapsed = Date.now() - startTime;
  return Math.max(0, SESSION_CONFIG.SESSION_DURATION - elapsed);
}

/**
 * Provider para el manejo del timeout de sesión
 * Debe envolver los componentes que necesiten acceso al estado de sesión
 */
export function SessionTimeoutContextProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, logout } = useAuthStore();

  // Estado del tiempo restante (en ms)
  // Inicializar desde localStorage para evitar flash de 30min en el primer render
  const [timeRemaining, setTimeRemaining] = useState(() => getTimeRemaining());
  // Estado para mostrar el modal de advertencia
  const [showWarning, setShowWarning] = useState(false);
  // Estado para indicar si está extendiendo la sesión
  const [isExtending, setIsExtending] = useState(false);
  // Flag para indicar si el usuario desechó la advertencia
  const warningDismissedRef = useRef(false);
  // Flag para evitar múltiples inicializaciones
  const initializedRef = useRef(false);

  // Referencia al intervalo del contador
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  // Referencia a la última verificación remota para evitar llamadas frecuentes
  const lastCheckRef = useRef<number | null>(null);
  // Reintentos en caso de error o session === null. No forzar logout hasta agotar reintentos
  const verifyRetryRef = useRef({ count: 0, nextAttemptAt: 0 });
  // Evitar múltiples verificaciones remotas concurrentes
  const verifyingRef = useRef(false);
  const MAX_VERIFY_RETRIES = 3;
  const BASE_BACKOFF_MS = 2000; // 2s base

  /**
   * Inicializa o actualiza el tiempo de expiración desde el token
   */
  const syncWithToken = useCallback(() => {
    const remaining = getTimeRemaining();
    setTimeRemaining(remaining);

    if (remaining <= SESSION_CONFIG.WARNING_TIME && remaining > 0 && !warningDismissedRef.current) {
      setShowWarning(true);
    }
  }, []);

  /**
   * Extiende la sesión renovando el token de Supabase
   */
  const extendSession = useCallback(async (): Promise<boolean> => {
    setIsExtending(true);

    try {
      // Crear una promesa con timeout para evitar que quede colgado
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Timeout al renovar sesión')), 10000);
      });

      // Renovar el token de Supabase con timeout
      const refreshPromise = supabase.auth.refreshSession();

      const { data, error } = (await Promise.race([refreshPromise, timeoutPromise])) as Awaited<
        typeof refreshPromise
      >;

      if (error) {
        setIsExtending(false);
        return false;
      }

      if (data.session) {
        setShowWarning(false);
        warningDismissedRef.current = false;
        // Actualizar session_start_time para reiniciar el timer de 30 min
        // El token de Supabase se renueva automáticamente en la cookie
        const now = Date.now();
        localStorage.setItem('session_start_time', now.toString());
        const newExpiresAt = (data.session.expires_at ?? 0) * 1000;
        localStorage.setItem('session_expires_at', newExpiresAt.toString());
        // Re-sincronizar el timer UI inmediatamente
        syncWithToken();
        setIsExtending(false);
        return true;
      }

      setIsExtending(false);
      return false;
    } catch {
      setIsExtending(false);
      return false;
    }
  }, []); //eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Descarta el modal de advertencia sin extender la sesión
   */
  const dismissWarning = useCallback(() => {
    setShowWarning(false);
    warningDismissedRef.current = true;
  }, []);

  /**
   * Abre el modal de advertencia manualmente
   */
  const openWarning = useCallback(() => {
    setShowWarning(true);
    warningDismissedRef.current = false;
  }, []);

  /**
   * Cierra la sesión del usuario
   */
  const handleLogout = useCallback(async () => {
    // Primero cerrar sesión en el store local para actualizar la UI inmediatamente
    logout();

    try {
      // Luego intentar cerrar sesión en Supabase
      await supabase.auth.signOut();
    } catch {
      // No importa si falla, ya cerramos sesión localmente
    }
  }, [logout]);

  /**
   * Formatea milisegundos a formato "MM:SS"
   */
  const formatTime = useCallback((ms: number): string => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  // Efecto para re-sincronizar cuando la pestaña vuelve a estar visible
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncWithToken();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, syncWithToken]);

  // Efecto para sincronizar con el token al iniciar
  useEffect(() => {
    if (!isAuthenticated) {
      initializedRef.current = false;
      return;
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      syncWithToken();
    }
  }, [isAuthenticated, syncWithToken]);

  // Efecto principal del timer
  useEffect(() => {
    // Solo ejecutar si el usuario está autenticado
    if (!isAuthenticated) {
      // Limpiar timer si existe
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      // Resetear estados
      setTimeRemaining(SESSION_CONFIG.SESSION_DURATION);
      setShowWarning(false);
      warningDismissedRef.current = false;
      return;
    }

    // Crear intervalo para actualizar el contador
    timerRef.current = setInterval(async () => {
      const remaining = getTimeRemaining();
      setTimeRemaining(remaining);

      // Mostrar advertencia cuando quedan 5 minutos (si no fue descartada)
      if (
        remaining <= SESSION_CONFIG.WARNING_TIME &&
        remaining > 0 &&
        !warningDismissedRef.current
      ) {
        setShowWarning(true);
      }

      // Cerrar sesión cuando el tiempo expira
      if (remaining <= 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        handleLogout();
        return;
      }

      // Verificar cada 30 segundos si la sesión sigue siendo válida en Supabase
      // Esto maneja casos donde el token expira en el servidor pero el timer local no lo sabe
      const now = Date.now();
      const lastCheck = lastCheckRef.current;
      // Si no hay registro de última verificación o han pasado >= 30s desde la última verificación
      if (!lastCheck || now - lastCheck >= 30000) {
        // Si ya hay una verificación en progreso, saltarla
        if (verifyingRef.current) return;

        // Si hay un nextAttemptAt programado y aún no llegó, saltar la verificación
        if (verifyRetryRef.current.nextAttemptAt && now < verifyRetryRef.current.nextAttemptAt) {
          return;
        }

        verifyingRef.current = true;
        try {
          // Marcar la última verificación (no reactivo)
          lastCheckRef.current = now;

          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (session) {
            // Sesión válida: resetear reintentos
            verifyRetryRef.current.count = 0;
            verifyRetryRef.current.nextAttemptAt = 0;
          } else {
            // session === null -> intentar reintentar con backoff antes de cerrar sesión
            verifyRetryRef.current.count += 1;
            const attempt = verifyRetryRef.current.count;
            if (attempt >= MAX_VERIFY_RETRIES) {
              if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
              }
              handleLogout();
            } else {
              const backoff = BASE_BACKOFF_MS * Math.pow(2, attempt - 1);
              verifyRetryRef.current.nextAttemptAt = now + backoff;
            }
          }
        } catch {
          // Error al consultar: incrementar contador y programar reintento exponencial
          verifyRetryRef.current.count += 1;
          const attempt = verifyRetryRef.current.count;
          if (attempt >= MAX_VERIFY_RETRIES) {
            // Tras agotar reintentos sin éxito, no forzar logout inmediato (riesgo de falsos positivos),
            // simplemente resetear contador y esperar a la próxima ventana de verificación.

            verifyRetryRef.current.count = 0;
            verifyRetryRef.current.nextAttemptAt = 0;
          } else {
            const backoff = BASE_BACKOFF_MS * Math.pow(2, attempt - 1);
            verifyRetryRef.current.nextAttemptAt = now + backoff;
          }
        } finally {
          verifyingRef.current = false;
        }
      }
    }, SESSION_CONFIG.TICK_INTERVAL);

    // Cleanup al desmontar
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isAuthenticated, handleLogout]);

  // El timer usa session_start_time (tiempo de login real), no expires_at del token.
  // Esto previene que autoRefreshToken renueve la sesión indefinidamente.

  const value: SessionTimeoutContextValue = {
    timeRemaining,
    showWarning,
    extendSession,
    dismissWarning,
    openWarning,
    formattedTime: formatTime(timeRemaining),
    isExtending,
    logout: handleLogout,
  };

  return <SessionTimeoutContext.Provider value={value}>{children}</SessionTimeoutContext.Provider>;
}

/**
 * Hook para acceder al contexto de timeout de sesión
 * Debe usarse dentro de SessionTimeoutContextProvider
 */
export function useSessionTimeoutContext(): SessionTimeoutContextValue {
  const context = useContext(SessionTimeoutContext);

  if (!context) {
    throw new Error('useSessionTimeoutContext must be used within SessionTimeoutContextProvider');
  }

  return context;
}
