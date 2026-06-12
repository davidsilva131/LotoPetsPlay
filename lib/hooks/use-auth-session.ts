'use client';

import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/lib/store/auth-store';
import { authSessionRepository } from '@/src/infrastructure/di/container';
import { SUPABASE_CONFIGURED } from '@/src/infrastructure/config/supabase';
import { useUserProfile } from '@/lib/hooks/use-user-profile';
import { debug } from '@/lib/utils/debug';
import type { AuthSession } from '@/domain/entities/AuthSession';
import { UserEntity } from '@/src/domain/models/UserEntity';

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

function buildUserFromAuthSession(session: AuthSession) {
  return UserEntity.fromPersistence({
    id: session.userId,
    email: session.email,
    firstName: session.userMetadata.first_name || '',
    lastName: session.userMetadata.last_name || '',
    phoneNumber: session.userMetadata.phone_number || '',
    documentType: session.userMetadata.document_type || 'CC',
    documentNumber: session.userMetadata.document_number || '',
    createdAt: new Date(session.createdAt),
  });
}

export function persistSessionTimers(session: AuthSession) {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (!localStorage.getItem('session_start_time')) {
    localStorage.setItem('session_start_time', now.toString());
  }
  if (!localStorage.getItem('session_expires_at') && session.expiresAt !== null) {
    const expiresAtMs = session.expiresAt * 1000;
    localStorage.setItem('session_expires_at', expiresAtMs.toString());
  }
}

export function useAuthSession() {
  const { fetchProfile } = useUserProfile();
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const setLoading = useAuthStore((state) => state.setLoading);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  const isRecoveryModeRef = useRef(false);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionProcessedRef = useRef(false);
  const sessionFromAuthCallbackRef = useRef<AuthSession | null>(null);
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

    const clearLoadingTimeout = () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
    };

    const fetchProfileAndSetUser = async (session: AuthSession) => {
      const currentUser = useAuthStore.getState().user;
      if (currentUser && currentUser.balance !== undefined) {
        debug('fetchProfileAndSetUser: Profile already loaded, skipping');
        return;
      }
      if (!profileFetchStartedRef.current) {
        profileFetchStartedRef.current = true;
      }
      debug('fetchProfileAndSetUser: Starting', { userId: session.userId });
      const basicUser = buildUserFromAuthSession(session);

      const profile = await Promise.race([
        fetchProfile(session.userId),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
      ]);

      if (profile === null) {
        debug('fetchProfileAndSetUser: Timeout/error, retrying in 2s');
        profileFetchStartedRef.current = false;
        setTimeout(() => fetchProfileAndSetUser(session), 2000);
        return;
      }

      const fullUser = UserEntity.of({
        id: basicUser.id,
        email: basicUser.email.toString(),
        displayName: basicUser.displayName,
        balance: profile.balance || 0,
        balanceCurrency: 'USD',
        documentType: basicUser.documentType,
        documentNumber: basicUser.documentNumber,
        createdAt: basicUser.createdAt,
        username: profile.username ?? undefined,
        phoneNumber: basicUser.phoneNumber,
        isOnline: undefined,
        profileImage: profile.avatar_url ?? undefined,
        avatar_url: undefined,
      });
      setUser(fullUser.toInterface());
      debug('fetchProfileAndSetUser: User set successfully', { hasProfile: !!profile });
    };

    const handleSession = (session: AuthSession) => {
      persistSessionTimers(session);
      setAccessToken(session.accessToken);
      setUser(buildUserFromAuthSession(session).toInterface());
      clearLoadingTimeout();
      setLoading(false);
      fetchProfileAndSetUser(session);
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

      debug('initSession: Calling getCurrentSession()');
      try {
        const session = await Promise.race([
          authSessionRepository.getCurrentSession(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
        ]);

        debug('initSession: getCurrentSession() result', { hasSession: !!session });

        if (!session) {
          debug('initSession: getSession timed out, checking auth callback');
          if (sessionFromAuthCallbackRef.current) {
            handleSession(sessionFromAuthCallbackRef.current);
            return;
          }
          await authSessionRepository.signOut();
          logout();
          return;
        }

        handleSession(session);
      } catch (err) {
        debug('initSession: Catch error', err);
        logout();
      } finally {
        clearLoadingTimeout();
        setLoading(false);
      }
    };

    initSession();

    const unsubscribe = authSessionRepository.onAuthStateChange((event, session) => {
      debug('onAuthStateChange:', event, { hasSession: !!session });

      const isRecoveryFlow = isPasswordRecoveryFlow() || isRecoveryModeRef.current;

      if (event === 'PASSWORD_RECOVERY') {
        debug('onAuthStateChange: PASSWORD_RECOVERY');
        isRecoveryModeRef.current = true;
        return;
      }

      if (isRecoveryFlow && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        debug('onAuthStateChange: Recovery flow - ignoring', event);
        return;
      }

      if (event === 'INITIAL_SESSION') {
        debug('onAuthStateChange: INITIAL_SESSION (should not happen with new flow)');
      }

      if (event === 'SIGNED_IN' && session) {
        debug('onAuthStateChange: SIGNED_IN');
        persistSessionTimers(session);
        setAccessToken(session.accessToken);
        sessionFromAuthCallbackRef.current = session;

        const currentUser = useAuthStore.getState().user;
        const hasProfileData = currentUser && currentUser.balance !== undefined;
        if (!hasProfileData) {
          setUser(buildUserFromAuthSession(session).toInterface());
        } else {
          debug('onAuthStateChange: User already has profile data, skipping setUser');
        }

        profileFetchStartedRef.current = false;
        fetchProfileAndSetUser(session);
      } else if (event === 'SIGNED_OUT') {
        debug('onAuthStateChange: SIGNED_OUT');
        isRecoveryModeRef.current = false;
        setAccessToken(null);
        logout();
      } else if (event === 'USER_UPDATED') {
        debug('onAuthStateChange: USER_UPDATED');
        isRecoveryModeRef.current = false;
      } else if (event === 'TOKEN_REFRESHED' && session) {
        debug('onAuthStateChange: TOKEN_REFRESHED');
        setAccessToken(session.accessToken);
        persistSessionTimers(session);
      }
    });

    return () => {
      clearLoadingTimeout();
      unsubscribe();
    };
  }, [setUser, logout, setLoading, setAccessToken, fetchProfile]);
}
