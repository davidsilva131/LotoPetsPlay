'use client';

import { useState, useCallback } from 'react';
import { useUserRepository } from './use-repositories';
import { debug } from '@/lib/utils/debug';
import type { UserProfileDTO } from '@/src/application/dto/auth/user-profile.dto';

export type UserProfile = UserProfileDTO;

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
  const authRepo = useUserRepository();

  const fetchProfile = useCallback(
    async (userId: string): Promise<UserProfile | null> => {
      setIsLoading(true);
      setError(null);

      try {
        debug('useUserProfile: Fetching profile for', userId);

        const userProfile = await authRepo.getProfile(userId);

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
    },
    [authRepo],
  );

  return { profile, isLoading, error, fetchProfile };
}
