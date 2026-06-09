'use client';

import { useEffect, useRef } from 'react';

export function usePausableInterval(callback: () => void, delay: number) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let paused = false;

    const tick = () => {
      if (paused) return;
      callbackRef.current();
    };

    const start = () => {
      if (intervalId !== null) return;
      intervalId = setInterval(tick, delay);
    };

    const stop = () => {
      if (intervalId === null) return;
      clearInterval(intervalId);
      intervalId = null;
    };

    const handlePageHide = () => {
      paused = true;
      stop();
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        paused = false;
        start();
      }
    };

    start();

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      stop();
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [delay]);
}
