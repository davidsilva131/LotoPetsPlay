import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

console.log('🔧 Configurando Supabase Client')
console.log('🔧 URL:', supabaseUrl ? '✅ Configurada' : '❌ Falta')
console.log('🔧 Key:', supabaseAnonKey ? '✅ Configurada' : '❌ Falta')

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

console.log('✅ Cliente de Supabase creado correctamente')
