import { createBrowserClient, createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function createSupabaseStub(reason: string) {
  return new Proxy(
    {},
    {
      get() {
        throw new Error(`Supabase client is not configured: ${reason}`);
      },
    },
  ) as unknown as SupabaseClient;
}

// Bandera para verificar si Supabase está configurado
export const SUPABASE_CONFIGURED = Boolean(
  supabaseUrl && supabaseAnonKey && isValidHttpUrl(supabaseUrl),
);

export const supabase = SUPABASE_CONFIGURED
  ? createBrowserClient(supabaseUrl!, supabaseAnonKey!)
  : createSupabaseStub(
      !supabaseUrl
        ? 'NEXT_PUBLIC_SUPABASE_URL is missing'
        : !supabaseAnonKey
          ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing'
          : 'NEXT_PUBLIC_SUPABASE_URL must be a valid http(s) URL',
    );

// Cliente admin para operaciones server-side (bypasea RLS)
// Usa createServerClient porque necesita cookie adapter para server-side
export const supabaseAdmin = SUPABASE_CONFIGURED
  ? (() => {
      // Solo para server-side - necesita cookie adapter
      // En la práctica esto se usa en API routes con cookie adapter
      return createBrowserClient(supabaseUrl!, supabaseServiceRoleKey!);
    })()
  : createSupabaseStub('SUPABASE_SERVICE_ROLE_KEY is missing');

// Helper para crear cliente server-side con cookie adapter
export function createServerClientWithCookies(cookies: {
  getAll: () => { name: string; value: string }[];
  setAll: (
    cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[],
  ) => void;
}) {
  if (!SUPABASE_CONFIGURED) {
    return createSupabaseStub('Supabase not configured');
  }

  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll: cookies.getAll,
      setAll: cookies.setAll,
    },
  });
}

// Helper para crear cliente admin server-side con cookie adapter
export function createAdminClientWithCookies(cookies: {
  getAll: () => { name: string; value: string }[];
  setAll: (
    cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[],
  ) => void;
}) {
  if (!SUPABASE_CONFIGURED || !supabaseServiceRoleKey) {
    return createSupabaseStub('Supabase admin not configured');
  }

  return createServerClient(supabaseUrl!, supabaseServiceRoleKey!, {
    cookies: {
      getAll: cookies.getAll,
      setAll: cookies.setAll,
    },
  });
}

// Función helper para crear cliente en componentes (legacy, mantener compatibilidad)
export const createClient = () => supabase;
