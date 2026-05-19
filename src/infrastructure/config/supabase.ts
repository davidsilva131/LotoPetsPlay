import { createClient as createSupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function createSupabaseStub(reason: string) {
  return new Proxy(
    {},
    {
      get() {
        throw new Error(`Supabase client is not configured: ${reason}`)
      },
    }
  ) as any
}

// Cliente público para operaciones normales
// IMPORTANTE: autoRefreshToken está deshabilitado para controlar manualmente
// la renovación de sesión y permitir que expire si el usuario no la extiende
export const supabase =
  supabaseUrl && supabaseAnonKey && isValidHttpUrl(supabaseUrl)
    ? createSupabaseClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: false, // Deshabilitar auto-refresh para control manual
          persistSession: true, // Mantener sesión en localStorage
          detectSessionInUrl: true, // Detectar tokens en URL (para magic links/recovery)
        },
      })
    : createSupabaseStub(
        !supabaseUrl
          ? 'NEXT_PUBLIC_SUPABASE_URL is missing'
          : !supabaseAnonKey
            ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing'
            : 'NEXT_PUBLIC_SUPABASE_URL must be a valid http(s) URL'
      );

// Cliente admin para operaciones que requieren bypasear RLS (solo en server-side)
export const supabaseAdmin =
  supabaseUrl && supabaseServiceRoleKey && isValidHttpUrl(supabaseUrl)
    ? createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : supabase;

// Función helper para crear cliente en componentes
export const createClient = () => supabase;
