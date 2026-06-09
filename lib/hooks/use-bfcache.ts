'use client';

import { useEffect } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';

export function useBfcache() {
  useEffect(() => {
    const cleanupSync = () => {
      try {
        const realtimeClient = (
          supabase as unknown as { realtime?: { conn?: WebSocket | null; disconnect: () => void } }
        ).realtime;

        if (realtimeClient?.conn) {
          realtimeClient.conn.close();
        }
        if (realtimeClient && typeof realtimeClient.disconnect === 'function') {
          realtimeClient.disconnect();
        }
      } catch {
        // Ignore - we're just trying to release resources
      }

      try {
        const authClient = (
          supabase as unknown as {
            auth?: { broadcastChannel?: BroadcastChannel | null };
          }
        ).auth;

        if (authClient?.broadcastChannel) {
          authClient.broadcastChannel.close();
          (authClient as { broadcastChannel: BroadcastChannel | null }).broadcastChannel = null;
        }
      } catch {
        // Ignore
      }

      try {
        const authClient = (
          supabase as unknown as {
            auth?: { stopAutoRefresh?: () => Promise<void> };
          }
        ).auth;

        if (authClient?.stopAutoRefresh) {
          void authClient.stopAutoRefresh();
        }
      } catch {
        // Ignore
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload();
      }
    };

    window.addEventListener('pagehide', cleanupSync);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pagehide', cleanupSync);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);
}
