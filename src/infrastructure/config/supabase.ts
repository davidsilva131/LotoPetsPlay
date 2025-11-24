import { createClient as createSupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔧 Configurando Supabase Client')
console.log('🔧 URL:', supabaseUrl ? '✅ Configurada' : '❌ Falta')
console.log('🔧 Anon Key:', supabaseAnonKey ? '✅ Configurada' : '❌ Falta')
console.log('🔧 Service Role Key:', supabaseServiceRoleKey ? '✅ Configurada' : '❌ Falta')

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Cliente público para operaciones normales
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey);

// Cliente admin para operaciones que requieren bypasear RLS (solo en server-side)
export const supabaseAdmin = supabaseServiceRoleKey 
  ? createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : supabase; // Fallback al cliente normal si no hay service role key

// Función helper para crear cliente en componentes
export const createClient = () => supabase;

console.log('✅ Cliente de Supabase creado correctamente')
