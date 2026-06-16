'use client';

import { useEffect, useState } from 'react';
import { useOnlineUsers } from './use-online-users';

export function useUserStats() {
  const { onlineCount } = useOnlineUsers();
  const [totalUsers, setTotalUsers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        setTotalUsers(data.totalUsers);
      } catch {
        setTotalUsers(0);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  return {
    onlineUsers: onlineCount,
    totalUsers,
    isLoading,
  };
}
