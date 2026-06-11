'use client';

import { useState, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { debug } from '@/lib/utils/debug';

export interface UserProfile {
  balance: number;
  balance_ves: number;
  avatar_url: string | null;
  username: string | null;
}

interface UseUserProfileReturn {
  profile: UserProfile | null;
  isLoading: boolean;
  error: Error | null;
  fetchProfile: (userId: string) => Promise<UserProfile | null>;
}

export function useUserProfile(): UseUserProfileReturn {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    setIsLoading(true);
    setError(null);

    try {
      debug('useUserProfile: Fetching profile for', userId);

      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('balance, balance_ves, avatar_url, username')
        .eq('id', userId)
        .single();

      if (fetchError || !data) {
        throw new Error(fetchError?.message || 'Failed to fetch profile');
      }

      const userProfile: UserProfile = {
        balance: data.balance ?? 0,
        balance_ves: data.balance_ves ?? 0,
        avatar_url: data.avatar_url ?? null,
        username: data.username ?? null,
      };

      setProfile(userProfile);
      debug('useUserProfile: Profile fetched successfully');
      return userProfile;
    } catch (err) {
      const fetchError = err instanceof Error ? err : new Error('Unknown error');
      setError(fetchError);
      debug('useUserProfile: Error', fetchError.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { profile, isLoading, error, fetchProfile };
}
