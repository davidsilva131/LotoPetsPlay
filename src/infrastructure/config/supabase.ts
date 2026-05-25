import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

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

// Cliente público para operaciones normales
// Verificamos si está configurado correctamente y exportamos una bandera
export const SUPABASE_CONFIGURED = Boolean(
  supabaseUrl && supabaseAnonKey && isValidHttpUrl(supabaseUrl),
);

export const supabase = SUPABASE_CONFIGURED
  ? createSupabaseClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        // Habilitar autoRefreshToken para que Supabase renueve tokens automáticamente
        // Esto previene que sesiones válidas caduquen al recargar la página en producción.
        autoRefreshToken: true,
        persistSession: true, // Mantener sesión en localStorage
        detectSessionInUrl: true, // Detectar tokens en URL (para magic links/recovery)
      },
    })
  : createSupabaseStub(
      !supabaseUrl
        ? 'NEXT_PUBLIC_SUPABASE_URL is missing'
        : !supabaseAnonKey
          ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing'
          : 'NEXT_PUBLIC_SUPABASE_URL must be a valid http(s) URL',
    );

// Cliente admin para operaciones que requieren bypasear RLS (solo en server-side)
export const supabaseAdmin =
  supabaseUrl && supabaseServiceRoleKey && isValidHttpUrl(supabaseUrl)
    ? createSupabaseClient(supabaseUrl!, supabaseServiceRoleKey!, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : supabase;

// Función helper para crear cliente en componentes
export const createClient = () => supabase;
