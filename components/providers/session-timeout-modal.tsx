'use client';

import { useSessionTimeoutContext } from '@/lib/context/session-timeout-context';
import { Clock, LogOut, RefreshCw, Timer } from 'lucide-react';

/**
 * Modal de advertencia de expiración de sesión
 * 
 * Se muestra 5 minutos antes de que expire la sesión
 * Permite al usuario extender la sesión o cerrarla
 */
export function SessionTimeoutModal() {
  const { 
    showWarning, 
    extendSession, 
    dismissWarning, 
    formattedTime, 
    isExtending,
    logout
  } = useSessionTimeoutContext();

  const handleExtendSession = async () => {
    const success = await extendSession();
    if (!success) {
      console.error('No se pudo extender la sesión');
    }
  };

  if (!showWarning) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop oscuro con blur */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={dismissWarning}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        className="relative z-10 w-full max-w-sm bg-[#1a1a2e] border border-purple-500/30 rounded-2xl shadow-2xl shadow-purple-500/20 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Barra decorativa superior */}
        <div className="h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-yellow-500" />

        {/* Contenido */}
        <div className="p-6">
          {/* Icono */}
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-2 border-yellow-500/50 flex items-center justify-center">
                <Timer className="w-8 h-8 text-yellow-500" />
              </div>
              {/* Pulso animado */}
              <div className="absolute inset-0 w-16 h-16 rounded-full border-2 border-yellow-500/30 animate-ping" />
            </div>
          </div>

          {/* Título */}
          <h2 className="text-xl font-bold text-white text-center mb-2">
            Sesión por expirar
          </h2>
          <p className="text-gray-400 text-sm text-center mb-6">
            Por seguridad, tu sesión se cerrará automáticamente.
          </p>

          {/* Contador */}
          <div className="bg-[#252545] rounded-xl p-4 mb-6 border border-purple-500/20">
            <p className="text-xs text-gray-500 text-center mb-1 uppercase tracking-wider">
              Tiempo restante
            </p>
            <div className="flex items-center justify-center gap-1">
              <Clock className="w-5 h-5 text-yellow-500" />
              <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 font-mono tracking-widest">
                {formattedTime}
              </p>
            </div>
          </div>

          {/* Pregunta */}
          <p className="text-gray-400 text-sm text-center mb-6">
            ¿Deseas continuar con tu sesión activa?
          </p>

          {/* Botones */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={async () => {
                // call logout from context which handles store + supabase signOut
                try {
                  await logout();
                } catch (error) {
                  console.error('Error en logout desde modal:', error);
                }
              }}
              disabled={isExtending}
              className="flex-1 px-4 py-3 rounded-xl bg-[#252545] border border-gray-600/50 text-gray-300 font-medium text-sm hover:bg-[#2a2a4a] hover:border-gray-500 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Cerrar sesión</span>
            </button>
            <button
              onClick={handleExtendSession}
              disabled={isExtending}
              className="flex-1 px-5 py-3 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-medium text-sm hover:from-pink-500 hover:to-purple-500 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-purple-500/30 whitespace-nowrap"
            >
              {isExtending ? (
                <>
                  <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
                  <span>Extendiendo...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  <span>Extender sesión</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
