'use client';

import dynamic from 'next/dynamic';
import { SessionTimeoutContextProvider } from '@/lib/context/session-timeout-context';

const SessionTimeoutModal = dynamic(
  () => import('./session-timeout-modal').then((m) => ({ default: m.SessionTimeoutModal })),
  { ssr: false },
);

const SessionTimerIndicator = dynamic(
  () => import('./session-timer-indicator').then((m) => ({ default: m.SessionTimerIndicator })),
  { ssr: false },
);

export function SessionTimeoutProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionTimeoutContextProvider>
      {children}
      <SessionTimerIndicator />
      <SessionTimeoutModal />
    </SessionTimeoutContextProvider>
  );
}
