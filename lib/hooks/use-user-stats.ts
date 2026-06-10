'use client';

import { useEffect, useState } from 'react';
import { getUserStatsUseCase } from '@/src/infrastructure/di/container';
import { useOnlineUsers } from './use-online-users';

export function useUserStats() {
  const { onlineCount } = useOnlineUsers();
  const [totalUsers, setTotalUsers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const stats = await getUserStatsUseCase.execute();
      setTotalUsers(stats.totalUsers);
      setIsLoading(false);
    }
    load();
  }, []);

  return {
    onlineUsers: onlineCount,
    totalUsers,
    isLoading,
  };
}
