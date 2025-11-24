'use client';

import { useAuthSession } from '@/lib/hooks/use-auth-session';

export function AuthStoreProvider({ children }: { children: React.ReactNode }) {
  // Sincronizar sesión de Supabase con Zustand
  // Supabase maneja la persistencia con sus propios tokens en localStorage
  useAuthSession();

  return <>{children}</>;
}
