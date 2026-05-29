import { NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

import type { RegisterData } from '@/src/domain/entities';
import {
  preventSqlInjection,
  sanitizeDocumentNumber,
  sanitizeEmail,
  sanitizePhoneNumber,
  sanitizeString,
} from '@/lib/utils/sanitization';

type RegisterErrorCode = 'email' | 'document_number' | 'unknown';

function json(
  status: number,
  body: { success: boolean; error?: RegisterErrorCode; message?: string; userId?: string },
) {
  return NextResponse.json(body, { status });
}

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  let payload: RegisterData;
  try {
    payload = (await req.json()) as RegisterData;
  } catch {
    return json(400, { success: false, error: 'unknown', message: 'Payload inválido' });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const missing: string[] = [];
  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!anonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (missing.length > 0) {
    return json(500, {
      success: false,
      error: 'unknown',
      message: `Supabase no configurado. Falta: ${missing.join(', ')}`,
    });
  }

  // After missing-check above, supabaseUrl is guaranteed.
  const url = supabaseUrl as string;
  if (!isValidHttpUrl(url)) {
    return json(500, {
      success: false,
      error: 'unknown',
      message: 'NEXT_PUBLIC_SUPABASE_URL no es una URL valida (http/https)',
    });
  }

  // Sanitizar en server (no confiar en cliente)
  const email = preventSqlInjection(sanitizeEmail(payload.email));
  const documentNumber = sanitizeDocumentNumber(payload.documentNumber);

  const admin = createSupabaseClient(url, serviceRoleKey as string, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const supabase = createSupabaseClient(url, anonKey as string, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Validar duplicados antes de signUp
  const [{ data: emailExists }, { data: docExists }] = await Promise.all([
    admin.from('profiles').select('id').eq('email', email).maybeSingle(),
    admin.from('profiles').select('id').eq('document_number', documentNumber).maybeSingle(),
  ]);

  if (emailExists) {
    return json(409, { success: false, error: 'email' });
  }
  if (docExists) {
    return json(409, { success: false, error: 'document_number' });
  }

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password: payload.password,
    options: {
      data: {
        first_name: preventSqlInjection(sanitizeString(payload.firstName)),
        last_name: preventSqlInjection(sanitizeString(payload.lastName)),
        phone_number: sanitizePhoneNumber(payload.phoneNumber),
        document_type: payload.documentType,
        document_number: documentNumber,
        is_adult: payload.isAdult,
      },
    },
  });

  if (authError) {
    const msg = authError.message || '';

    // Si Supabase oculta el error real del trigger, re-verificar para devolver un código tipado
    if (msg.includes('Database error saving new user')) {
      const [{ data: emailNow }, { data: docNow }] = await Promise.all([
        admin.from('profiles').select('id').eq('email', email).maybeSingle(),
        admin.from('profiles').select('id').eq('document_number', documentNumber).maybeSingle(),
      ]);
      if (emailNow) return json(409, { success: false, error: 'email' });
      if (docNow) return json(409, { success: false, error: 'document_number' });
    }

    if (msg.includes('User already registered') || msg.includes('email_already_registered')) {
      return json(409, { success: false, error: 'email' });
    }

    return json(500, { success: false, error: 'unknown', message: msg });
  }

  // Si el email ya existía, Supabase puede responder con user pero identities vacío.
  if (
    authData.user &&
    Array.isArray(authData.user.identities) &&
    authData.user.identities.length === 0
  ) {
    return json(409, { success: false, error: 'email' });
  }

  return json(200, { success: true, userId: authData.user?.id });
}
