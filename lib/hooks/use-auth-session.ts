'use client';

import { useEffect, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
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
  const sessionProcessedRef = useRef(false);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) {
      setLoading(false);
      return;
    }

    loadingTimeoutRef.current = setTimeout(() => {
      if (!sessionProcessedRef.current) {
        setLoading(false);
      }
    }, 5000);

    const isRecoveryFlow = isPasswordRecoveryFlow();
    if (isRecoveryFlow) {
      isRecoveryModeRef.current = true;
    }

    const clearLoadingTimeout = () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
    };

    const fetchProfileAndSetUser = async (session: Session) => {
      const basicUser = buildUserFromSession(session);
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        const fullUser = profile
          ? {
              ...basicUser,
              username: profile.username,
              profileImage: profile.avatar_url,
              balance: profile.balance || 0,
            }
          : basicUser;

        setUser(fullUser);
      } catch {
        setUser(basicUser);
      }
    };

    const initSession = async () => {
      if (sessionProcessedRef.current) return;
      sessionProcessedRef.current = true;

      const isRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;
      if (isRecoveryFlow) {
        setLoading(false);
        return;
      }

      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          logout();
          return;
        }

        if (session?.user) {
          const now = Date.now();
          if (!localStorage.getItem('session_start_time')) {
            localStorage.setItem('session_start_time', now.toString());
          }
          if (!localStorage.getItem('session_expires_at')) {
            const expiresAtMs = (session.expires_at ?? 0) * 1000;
            localStorage.setItem('session_expires_at', expiresAtMs.toString());
          }
          await fetchProfileAndSetUser(session);
        } else {
          logout();
        }
      } catch {
        logout();
      } finally {
        clearLoadingTimeout();
        setLoading(false);
      }
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      const isRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;

      if (event === 'PASSWORD_RECOVERY') {
        isRecoveryModeRef.current = true;
        return;
      }

      if (isRecoveryFlow) {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          return;
        }
      }

      if (event === 'SIGNED_IN' && session?.user) {
        const now = Date.now();
        const expiresAtMs = (session.expires_at ?? 0) * 1000;
        if (!localStorage.getItem('session_start_time')) {
          localStorage.setItem('session_start_time', now.toString());
        }
        localStorage.setItem('session_expires_at', expiresAtMs.toString());
        await fetchProfileAndSetUser(session);
      } else if (event === 'SIGNED_OUT') {
        isRecoveryModeRef.current = false;
        logout();
      } else if (event === 'USER_UPDATED') {
        isRecoveryModeRef.current = false;
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        const now = Date.now();
        const expiresAtMs = (session.expires_at ?? 0) * 1000;
        localStorage.setItem('session_start_time', now.toString());
        localStorage.setItem('session_expires_at', expiresAtMs.toString());
      }
    });

    return () => {
      clearLoadingTimeout();
      subscription.unsubscribe();
    };
  }, [setUser, logout, setLoading]);
}
