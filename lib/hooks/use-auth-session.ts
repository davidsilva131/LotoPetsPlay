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
      setLoading(false);
      return;
    }

    loadingTimeoutRef.current = setTimeout(() => {
      setLoading(false);
    }, 10000);

    const isRecoveryFlow = isPasswordRecoveryFlow();
    if (isRecoveryFlow) {
      isRecoveryModeRef.current = true;
    }

    const checkSession = async () => {
      try {
        setLoading(true);

        if (isRecoveryFlow || isRecoveryModeRef.current) {
          setLoading(false);
          return;
        }

        let session = null;

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);

          const response = await fetch('/api/auth/session', {
            credentials: 'include',
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            const data = await response.json();
            if (data.authenticated && data.user) {
              session = {
                user: {
                  id: data.user.id,
                  email: data.user.email,
                  created_at: data.user.created_at,
                  user_metadata: {},
                },
                expires_at: Date.now() + 3600000,
              } as unknown as Session;
            }
          }
        } catch {
          // API call failed - ignore and try browser client below
        }

        if (!session) {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const result = await supabase.auth.getSession();
            clearTimeout(timeoutId);

            if (result.data.session) {
              session = result.data.session;
            }
          } catch (_err) {
            // getSession failed - ignore
          }
        }

        if (!session) {
          try {
            const userResult = await supabase.auth.getUser();
            if (userResult.data.user) {
              session = { user: userResult.data.user, expires_at: Date.now() + 3600000 } as Session;
            }
          } catch (_err) {
            // getUser also failed
          }
        }

        if (session?.user) {
          const basicUser = buildUserFromSession(session);

          // Fetch profile data BEFORE setting user, so avatar is available immediately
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
        } else {
          logout();
        }
      } catch {
        // Silently fail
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

      if (event === 'INITIAL_SESSION' && !session?.user) {
        return;
      }

      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        const now = Date.now();

        if (event === 'INITIAL_SESSION') {
          const existingStartTime = localStorage.getItem('session_start_time');
          if (existingStartTime) {
            const startTime = parseInt(existingStartTime, 10);
            const SESSION_DURATION = 30 * 60 * 1000;
            const elapsed = now - startTime;

            if (elapsed >= SESSION_DURATION) {
              logout();
              return;
            }
          }
        }

        if (event === 'SIGNED_IN') {
          const expiresAtMs = (session.expires_at ?? 0) * 1000;
          if (!localStorage.getItem('session_start_time')) {
            localStorage.setItem('session_start_time', now.toString());
          }
          localStorage.setItem('session_expires_at', expiresAtMs.toString());
        }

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
