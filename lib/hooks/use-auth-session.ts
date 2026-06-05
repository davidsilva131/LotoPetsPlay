'use client';

import { useEffect, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase, SUPABASE_CONFIGURED } from '@/src/infrastructure/config/supabase';
import { debug } from '@/lib/utils/debug';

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
  const sessionFromAuthCallbackRef = useRef<Session | null>(null);
  const profileFetchStartedRef = useRef(false);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) {
      debug('useAuthSession: Supabase not configured');
      setLoading(false);
      return;
    }

    debug('useAuthSession: Effect running');

    loadingTimeoutRef.current = setTimeout(() => {
      if (!sessionProcessedRef.current) {
        debug('useAuthSession: Timeout fired, session not processed');
        setLoading(false);
      }
    }, 5000);

    const isRecoveryFlow = isPasswordRecoveryFlow();
    if (isRecoveryFlow) {
      debug('useAuthSession: Recovery flow detected');
      isRecoveryModeRef.current = true;
    }

    const clearLoadingTimeout = () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
    };

    const fetchProfileAndSetUser = async (session: Session) => {
      const currentUser = useAuthStore.getState().user;
      if (currentUser && currentUser.balance !== undefined) {
        debug('fetchProfileAndSetUser: Profile already loaded, skipping');
        return;
      }

      if (profileFetchStartedRef.current) {
        debug('fetchProfileAndSetUser: Already started, retrying');
      } else {
        profileFetchStartedRef.current = true;
      }

      debug('fetchProfileAndSetUser: Starting', { userId: session.user.id });
      const basicUser = buildUserFromSession(session);

      const timeoutPromise = new Promise<'timeout'>((resolve) => {
        setTimeout(() => resolve('timeout'), 5000);
      });

      const profilePromise = supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      try {
        const result = await Promise.race([profilePromise, timeoutPromise]);

        if (result === 'timeout') {
          debug('fetchProfileAndSetUser: Profile fetch timeout, scheduling retry in 2s');
          profileFetchStartedRef.current = false;
          setTimeout(() => {
            debug('fetchProfileAndSetUser: Retrying profile fetch');
            fetchProfileAndSetUser(session);
          }, 2000);
          return;
        }

        const { data: profile, error: profileError } = result;

        if (profileError) {
          debug('fetchProfileAndSetUser: Profile fetch error', profileError.message);
        }

        const fullUser = profile
          ? {
              ...basicUser,
              username: profile.username,
              profileImage: profile.avatar_url,
              balance: profile.balance || 0,
            }
          : basicUser;

        setUser(fullUser);
        debug('fetchProfileAndSetUser: User set successfully', { hasProfile: !!profile });
      } catch (err) {
        debug('fetchProfileAndSetUser: Catch error', err);
        setUser(basicUser);
      }
    };

    const initSession = async () => {
      if (sessionProcessedRef.current) {
        debug('initSession: Already processed, skipping');
        return;
      }
      sessionProcessedRef.current = true;

      const isRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;
      if (isRecoveryFlow) {
        debug('initSession: Recovery flow, skipping');
        setLoading(false);
        return;
      }

      debug('initSession: Calling getSession()');
      try {
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise<{ data: { session: null }; error: { message: string } }>(
          (resolve) => {
            setTimeout(
              () => resolve({ data: { session: null }, error: { message: 'getSession timeout' } }),
              3000,
            );
          },
        );

        const result = await Promise.race([sessionPromise, timeoutPromise]);
        const {
          data: { session },
          error,
        } = result;

        debug('initSession: getSession() result', {
          hasSession: !!session,
          hasUser: !!session?.user,
          error: error?.message,
        });

        if (error) {
          debug('initSession: Error from getSession', error.message);

          if (error.message === 'getSession timeout' && sessionFromAuthCallbackRef.current?.user) {
            debug('initSession: getSession timed out but we have session from onAuthStateChange');
            if (profileFetchStartedRef.current) {
              debug('initSession: fetchProfile already started by onAuthStateChange, skipping');
            } else {
              const session = sessionFromAuthCallbackRef.current;
              const now = Date.now();
              if (!localStorage.getItem('session_start_time')) {
                localStorage.setItem('session_start_time', now.toString());
              }
              if (!localStorage.getItem('session_expires_at')) {
                const expiresAtMs = (session.expires_at ?? 0) * 1000;
                localStorage.setItem('session_expires_at', expiresAtMs.toString());
              }
              setUser(buildUserFromSession(session));
              fetchProfileAndSetUser(session);
            }
          } else {
            await supabase.auth.signOut();
            logout();
          }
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
          setUser(buildUserFromSession(session));
          fetchProfileAndSetUser(session);
        } else {
          debug('initSession: No session or user, calling logout');
          logout();
        }
      } catch (err) {
        debug('initSession: Catch error', err);
        logout();
      } finally {
        clearLoadingTimeout();
        setLoading(false);
      }
    };

    const initTimer = setTimeout(() => {
      initSession();
    }, 200);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      debug('onAuthStateChange:', event, {
        hasSession: !!session,
        hasUser: !!session?.user,
      });

      const isRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;

      if (event === 'PASSWORD_RECOVERY') {
        debug('onAuthStateChange: PASSWORD_RECOVERY');
        isRecoveryModeRef.current = true;
        return;
      }

      if (isRecoveryFlow) {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          debug('onAuthStateChange: Recovery flow - ignoring', event);
          return;
        }
      }

      if (event === 'INITIAL_SESSION') {
        debug('onAuthStateChange: INITIAL_SESSION (should not happen with new flow)');
      }

      if (event === 'SIGNED_IN' && session?.user) {
        debug('onAuthStateChange: SIGNED_IN');
        sessionFromAuthCallbackRef.current = session;
        const now = Date.now();
        const expiresAtMs = (session.expires_at ?? 0) * 1000;
        if (!localStorage.getItem('session_start_time')) {
          localStorage.setItem('session_start_time', now.toString());
        }
        localStorage.setItem('session_expires_at', expiresAtMs.toString());

        const currentUser = useAuthStore.getState().user;
        const hasProfileData = currentUser && currentUser.balance !== undefined;

        if (!hasProfileData) {
          setUser(buildUserFromSession(session));
        } else {
          debug('onAuthStateChange: User already has profile data, skipping setUser');
        }

        profileFetchStartedRef.current = false;
        fetchProfileAndSetUser(session);
      } else if (event === 'SIGNED_OUT') {
        debug('onAuthStateChange: SIGNED_OUT');
        isRecoveryModeRef.current = false;
        logout();
      } else if (event === 'USER_UPDATED') {
        debug('onAuthStateChange: USER_UPDATED');
        isRecoveryModeRef.current = false;
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        debug('onAuthStateChange: TOKEN_REFRESHED');
        const now = Date.now();
        const expiresAtMs = (session.expires_at ?? 0) * 1000;
        localStorage.setItem('session_start_time', now.toString());
        localStorage.setItem('session_expires_at', expiresAtMs.toString());
      }
    });

    return () => {
      clearTimeout(initTimer);
      clearLoadingTimeout();
      subscription.unsubscribe();
    };
  }, [setUser, logout, setLoading]);
}
