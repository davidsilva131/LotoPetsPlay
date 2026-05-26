'use client';

import { useEffect, useRef } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase, SUPABASE_CONFIGURED } from '@/src/infrastructure/config/supabase';

function isPasswordRecoveryFlow(): boolean {
  if (typeof window === 'undefined') return false;

  const url = window.location.href;
  const hash = window.location.hash;
  const pathname = window.location.pathname;

  if (pathname === '/reset-password') return true;
  if (hash.includes('type=recovery')) return true;
  if (hash.includes('access_token') && pathname === '/reset-password') return true;
  if (url.includes('type=recovery')) return true;

  return false;
}

function buildUserFromSession(session: Session) {
  return {
    id: session.user.id,
    email: session.user.email || '',
    firstName: session.user.user_metadata?.first_name || '',
    lastName: session.user.user_metadata?.last_name || '',
    phoneNumber: session.user.user_metadata?.phone_number || '',
    documentType: session.user.user_metadata?.document_type || 'CC',
    documentNumber: session.user.user_metadata?.document_number || '',
    createdAt: new Date(session.user.created_at),
  };
}

export function useAuthSession() {
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const setLoading = useAuthStore((state) => state.setLoading);

  const isRecoveryModeRef = useRef(false);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) {
      console.error('⚠️ [AUTH-SESSION] Supabase no está configurado');
      setLoading(false);
      return;
    }

    loadingTimeoutRef.current = setTimeout(() => {
      console.warn('⚠️ [AUTH-SESSION] Timeout de seguridad - forzando setLoading(false)');
      setLoading(false);
    }, 20000);

    const isRecoveryFlow = isPasswordRecoveryFlow();
    if (isRecoveryFlow) {
      isRecoveryModeRef.current = true;
      console.log('🔐 [AUTH-SESSION] Flujo de recuperación detectado');
    }

    const checkSession = async () => {
      try {
        console.log('🔍 [AUTH-SESSION] Verificando sesión...');
        setLoading(true);

        if (isRecoveryFlow || isRecoveryModeRef.current) {
          console.log('🔐 [AUTH-SESSION] Flujo de recovery - omitiendo sync');
          setLoading(false);
          return;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        console.log('📦 [AUTH-SESSION] Sesión:', session ? 'Existe' : 'No existe');

        if (session?.user) {
          console.log('✅ [AUTH-SESSION] Usuario autenticado:', session.user.email);

          const basicUser = buildUserFromSession(session);
          setUser(basicUser);

          (async () => {
            try {
              const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();
              if (profile) {
                useAuthStore.getState().setUser({
                  ...basicUser,
                  username: profile.username,
                  profileImage: profile.avatar_url,
                  balance: profile.balance || 0,
                });
                console.log('✅ [AUTH-SESSION] Perfil actualizado desde DB');
              }
            } catch (err) {
              console.warn(
                '⚠️ [AUTH-SESSION] Error consultando perfil, usando metadata:',
                (err as Error).message,
              );
            }
          })();
        } else {
          console.log('⚠️ [AUTH-SESSION] Sin sesión');
          logout();
        }
      } catch (error) {
        console.error('❌ [AUTH-SESSION] Error al verificar sesión:', error);
      } finally {
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
          loadingTimeoutRef.current = null;
        }
        setLoading(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session: Session | null) => {
      console.log('🔐 [AUTH-SESSION] Auth event:', event);

      const currentlyInRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;

      if (event === 'PASSWORD_RECOVERY') {
        isRecoveryModeRef.current = true;
        return;
      }

      if (currentlyInRecoveryFlow) {
        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
          return;
        }
      }

      if (event === 'SIGNED_IN' && session?.user) {
        console.log('✅ [AUTH-SESSION] Login detectado');
        const basicUser = buildUserFromSession(session);
        setUser(basicUser);

        (async () => {
          try {
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            if (profile) {
              useAuthStore.getState().setUser({
                ...basicUser,
                username: profile.username,
                profileImage: profile.avatar_url,
                balance: profile.balance || 0,
              });
            }
          } catch (err) {
            console.warn('⚠️ [AUTH-SESSION] Error actualizando perfil:', (err as Error).message);
          }
        })();
      } else if (event === 'SIGNED_OUT') {
        isRecoveryModeRef.current = false;
        logout();
      } else if (event === 'USER_UPDATED') {
        isRecoveryModeRef.current = false;
      }
    });

    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      subscription.unsubscribe();
    };
  }, [setUser, logout, setLoading]);
}
