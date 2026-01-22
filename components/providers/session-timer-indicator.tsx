'use client';

import { useSessionTimeoutContext, SESSION_CONFIG } from '@/lib/context/session-timeout-context';
import { useAuthStore } from '@/lib/store/auth-store';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Indicador flotante del tiempo de sesión restante
 * 
 * Se muestra en la esquina inferior izquierda de la pantalla
 * Solo visible cuando el usuario está autenticado
 * Clickeable para abrir el modal de renovación de sesión
 */
export function SessionTimerIndicator() {
  const { isAuthenticated } = useAuthStore();
  const { timeRemaining, formattedTime, openWarning } = useSessionTimeoutContext();

  // No mostrar si no está autenticado
  if (!isAuthenticated) return null;

  // Calcular el porcentaje de tiempo restante para el color
  const percentRemaining = (timeRemaining / SESSION_CONFIG.SESSION_DURATION) * 100;
  
  // Determinar el color según el tiempo restante
  const getColorClasses = () => {
    if (percentRemaining <= 16.67) { // ~5 minutos o menos (warning time)
      return 'bg-red-500/90 text-white border-red-600 hover:bg-red-600/90';
    }
    if (percentRemaining <= 33.33) { // ~10 minutos o menos
      return 'bg-yellow-500/90 text-yellow-950 border-yellow-600 hover:bg-yellow-600/90';
    }
    return 'bg-card/90 text-foreground border-border hover:bg-accent/90';
  };

  return (
    <button
      onClick={openWarning}
      className={cn(
        'fixed bottom-4 left-4 z-40',
        'flex items-center gap-2 px-3 py-2',
        'rounded-lg border shadow-lg backdrop-blur-sm',
        'transition-all duration-300',
        'cursor-pointer',
        'hover:scale-105 hover:shadow-xl',
        'focus:outline-none focus:ring-2 focus:ring-primary/50',
        getColorClasses()
      )}
      title="Clic para gestionar tu sesión"
      aria-label={`Tiempo de sesión restante: ${formattedTime}. Clic para gestionar tu sesión`}
    >
      <Clock className="w-4 h-4" />
      <span className="font-mono text-sm font-medium tracking-wider">
        {formattedTime}
      </span>
    </button>
  );
}
