'use client';

import { useEffect } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';

export function useBfcache() {
  useEffect(() => {
    const handlePageHide = () => {
      void supabase.removeAllChannels();
    };

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);
}
