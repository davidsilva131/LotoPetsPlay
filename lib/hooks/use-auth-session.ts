'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase, SUPABASE_CONFIGURED } from '@/src/infrastructure/config/supabase';

/**
 * Verifica si estamos en un flujo de recuperación de contraseña
 * Chequea tanto la URL como el hash para detectar tokens de recovery
 */
function isPasswordRecoveryFlow(): boolean {
  if (typeof window === 'undefined') return false;

  const url = window.location.href;
  const hash = window.location.hash;
  const pathname = window.location.pathname;

  // Verificar si estamos en la página de reset-password
  if (pathname === '/reset-password') return true;

  // Verificar si el hash contiene tokens de recuperación
  if (hash.includes('type=recovery')) return true;
  if (
    hash.includes('type=signup') === false &&
    hash.includes('access_token') &&
    pathname === '/reset-password'
  )
    return true;

  // Verificar parámetros de URL
  if (url.includes('type=recovery')) return true;

  return false;
}

/**
 * Hook para sincronizar la sesión de Supabase con el store de Zustand
 *
 * IMPORTANTE: Este hook detecta y maneja el flujo de recuperación de contraseña
 * para evitar que el usuario sea "logueado" automáticamente cuando solo
 * quiere cambiar su contraseña.
 */
export function useAuthSession() {
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const setLoading = useAuthStore((state) => state.setLoading);
  const pathname = usePathname();

  // Usar ref para rastrear si ya detectamos un flujo de recovery
  const isRecoveryModeRef = useRef(false);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Si Supabase no está configurado (p. ej. variables de entorno faltantes),
    // evitar intentar verificar sesión para no forzar un logout en producción.
    if (!SUPABASE_CONFIGURED) {
      console.error(
        '⚠️ [AUTH-SESSION] Supabase no está configurado (verifica NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY). Omitiendo verificación de sesión.',
      );
      setLoading(false);
      return;
    }
    // Timeout de seguridad: si después de 5 segundos sigue en loading, forzar a false
    loadingTimeoutRef.current = setTimeout(() => {
      console.warn('⚠️ [AUTH-SESSION] Timeout de seguridad - forzando setLoading(false)');
      setLoading(false);
    }, 5000);

    // Verificar inmediatamente si estamos en flujo de recovery
    const isRecoveryFlow = isPasswordRecoveryFlow();

    if (isRecoveryFlow) {
      isRecoveryModeRef.current = true;
      console.log('🔐 [AUTH-SESSION] Flujo de recuperación de contraseña detectado');
    }

    // Verificar sesión actual
    const checkSession = async () => {
      try {
        console.log('🔍 [AUTH-SESSION] Verificando sesión...');
        console.log('📍 [AUTH-SESSION] Pathname actual:', pathname);
        console.log(
          '🔐 [AUTH-SESSION] Es flujo de recovery:',
          isRecoveryFlow || isRecoveryModeRef.current,
        );
        setLoading(true);

        // Si estamos en flujo de recuperación, NO establecer usuario en el store
        if (isRecoveryFlow || isRecoveryModeRef.current) {
          console.log(
            '🔐 [AUTH-SESSION] En flujo de reset-password, omitiendo sync de usuario al store',
          );
          setLoading(false);
          return;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        console.log('📦 [AUTH-SESSION] Sesión de Supabase:', session ? 'Existe' : 'No existe');

        if (session?.user) {
          console.log('✅ [AUTH-SESSION] Usuario autenticado en Supabase:', session.user.email);
          // Obtener información adicional del perfil si existe
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile) {
            console.log('✅ [AUTH-SESSION] Perfil encontrado, guardando en store');
            setUser({
              id: profile.id,
              email: profile.email,
              firstName: profile.first_name,
              lastName: profile.last_name,
              phoneNumber: profile.phone_number,
              documentType: profile.document_type,
              documentNumber: profile.document_number,
              username: profile.username,
              profileImage: profile.avatar_url,
              createdAt: new Date(profile.created_at),
              balance: profile.balance || 0,
            });
          } else {
            // Si no hay perfil pero hay sesión, usar datos básicos del user
            console.log('⚠️ [AUTH-SESSION] Sin perfil, usando metadata');
            setUser({
              id: session.user.id,
              email: session.user.email || '',
              firstName: session.user.user_metadata?.first_name || '',
              lastName: session.user.user_metadata?.last_name || '',
              phoneNumber: session.user.user_metadata?.phone_number || '',
              documentType: session.user.user_metadata?.document_type || 'CC',
              documentNumber: session.user.user_metadata?.document_number || '',
              createdAt: new Date(session.user.created_at),
            });
          }
        } else {
          console.log('⚠️ [AUTH-SESSION] Sin sesión en Supabase');
          logout();
        }
      } catch (error) {
        console.error('❌ [AUTH-SESSION] Error al verificar sesión:', error);
        // No forzar logout aquí: podría ser un error transitorio (red, CORS, etc.)
        // Forzar logout en este punto provoca cierres de sesión intermitentes.
      } finally {
        // Limpiar timeout de seguridad
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
          loadingTimeoutRef.current = null;
        }
        setLoading(false);
      }
    };

    checkSession();

    // Escuchar cambios en la autenticación
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session: Session | null) => {
      console.log('🔐 [AUTH-SESSION] Auth state changed:', event);
      console.log('📍 [AUTH-SESSION] Pathname en evento:', pathname);
      console.log('🔐 [AUTH-SESSION] isRecoveryModeRef:', isRecoveryModeRef.current);

      // Verificar de nuevo si estamos en flujo de recovery (puede haber cambiado)
      const currentlyInRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;

      // Ignorar eventos de PASSWORD_RECOVERY - marcar que estamos en modo recovery
      if (event === 'PASSWORD_RECOVERY') {
        console.log('🔑 [AUTH-SESSION] Evento PASSWORD_RECOVERY detectado, marcando modo recovery');
        isRecoveryModeRef.current = true;
        return;
      }

      // CRÍTICO: Si estamos en flujo de recovery, ignorar TODOS los eventos que
      // intentan establecer al usuario como logueado
      if (currentlyInRecoveryFlow) {
        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
          console.log(
            `🔐 [AUTH-SESSION] Evento ${event} ignorado - estamos en flujo de recuperación`,
          );
          return;
        }
      }

      if (event === 'SIGNED_IN' && session?.user) {
        // Usuario inició sesión normalmente
        console.log('✅ [AUTH-SESSION] Login normal detectado');
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          setUser({
            id: profile.id,
            email: profile.email,
            firstName: profile.first_name,
            lastName: profile.last_name,
            phoneNumber: profile.phone_number,
            documentType: profile.document_type,
            documentNumber: profile.document_number,
            username: profile.username,
            profileImage: profile.avatar_url,
            createdAt: new Date(profile.created_at),
            balance: profile.balance || 0,
          });
        }
      } else if (event === 'SIGNED_OUT') {
        // Usuario cerró sesión - resetear el modo recovery
        isRecoveryModeRef.current = false;
        logout();
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('🔄 [AUTH-SESSION] Token refreshed');
      } else if (event === 'USER_UPDATED') {
        // Usuario actualizó sus datos (ej: cambio de contraseña exitoso)
        console.log('👤 [AUTH-SESSION] Usuario actualizado');
        // Limpiar timeout al desmontar
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
        }
        // Después de actualizar contraseña, resetear modo recovery
        isRecoveryModeRef.current = false;
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname, setUser, logout, setLoading]);
}
