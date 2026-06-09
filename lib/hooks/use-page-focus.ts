'use client';

import { useEffect, useRef } from 'react';

type FocusCallback = () => void | Promise<void>;

export function usePageFocus(onFocus: FocusCallback) {
  const handleFocus = useRef<() => void>(() => {
    void onFocus();
  });

  useEffect(() => {
    handleFocus.current = () => {
      void onFocus();
    };
  }, [onFocus]);

  useEffect(() => {
    const listener = () => {
      handleFocus.current();
    };

    window.addEventListener('focus', listener);
    document.addEventListener('visibilitychange', listener);

    return () => {
      window.removeEventListener('focus', listener);
      document.removeEventListener('visibilitychange', listener);
    };
  }, []);
}
