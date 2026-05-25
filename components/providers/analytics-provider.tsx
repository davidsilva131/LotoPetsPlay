/**
 * Componente de Provider para Analytics
 * Inicializa el tracking de página automáticamente
 */
'use client';

import { usePageTracking } from '@/lib/hooks/use-analytics';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  usePageTracking();

  return <>{children}</>;
}
