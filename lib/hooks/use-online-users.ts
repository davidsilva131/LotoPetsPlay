'use client';

import { useEffect, useState } from 'react';
import type { IPresencePort } from '@/domain/repositories/IPresencePort';
import { supabasePresencePort as defaultPresencePort } from '@/src/infrastructure/di/container';

export function useOnlineUsers(presencePort: IPresencePort = defaultPresencePort) {
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    if (!presencePort) return;

    presencePort.trackPresence();

    const unsubscribe = presencePort.subscribeToPresenceChanges((count) => {
      setOnlineCount(count);
    });

    return () => {
      unsubscribe();
    };
  }, [presencePort]);

  return { onlineCount };
}
