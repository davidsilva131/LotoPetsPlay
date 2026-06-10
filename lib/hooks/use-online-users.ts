'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';

export function useOnlineUsers() {
  const [onlineCount, setOnlineCount] = useState(0);

  const handleSync = useCallback(() => {
    const state = supabase.channel('online-users').presenceState();
    setOnlineCount(Object.keys(state).length);
  }, []);

  useEffect(() => {
    const channel = supabase.channel('online-users');

    channel.on('presence', { event: 'sync' }, handleSync).subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [handleSync]);

  return { onlineCount };
}
