import { NextResponse } from 'next/server';
import { supabase, getSupabaseAdmin } from '@/infrastructure/config/supabase';

import type { RegisterData } from '@/domain/types/auth';
import {
  sanitizeDocumentNumber,
  sanitizePhoneNumber,
  sanitizeString,
} from '@/lib/utils/sanitization';

type RegisterErrorCode = 'email' | 'document_number' | 'unknown';

export async function POST(req: Request) {
  let payload: RegisterData;
  try {
    payload = (await req.json()) as RegisterData;
  } catch {
    return NextResponse.json(
      { success: false, error: 'unknown' as RegisterErrorCode, message: 'Payload inválido' },
      { status: 400 },
    );
  }

  const documentNumber = sanitizeDocumentNumber(payload.documentNumber);
  const admin = getSupabaseAdmin();

  const [{ data: emailExists }, { data: docExists }] = await Promise.all([
    admin.from('profiles').select('id').eq('email', payload.email).maybeSingle(),
    admin.from('profiles').select('id').eq('document_number', documentNumber).maybeSingle(),
  ]);

  if (emailExists) {
    return NextResponse.json(
      { success: false, error: 'email' as RegisterErrorCode },
      { status: 409 },
    );
  }
  if (docExists) {
    return NextResponse.json(
      { success: false, error: 'document_number' as RegisterErrorCode },
      { status: 409 },
    );
  }

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        first_name: sanitizeString(payload.firstName),
        last_name: sanitizeString(payload.lastName),
        phone_number: sanitizePhoneNumber(payload.phoneNumber),
        document_type: payload.documentType,
        document_number: documentNumber,
        is_adult: payload.isAdult,
      },
    },
  });

  if (authError) {
    const msg = authError.message || '';

    if (msg.includes('Database error saving new user')) {
      const [{ data: emailNow }, { data: docNow }] = await Promise.all([
        admin.from('profiles').select('id').eq('email', payload.email).maybeSingle(),
        admin.from('profiles').select('id').eq('document_number', documentNumber).maybeSingle(),
      ]);
      if (emailNow) {
        return NextResponse.json(
          { success: false, error: 'email' as RegisterErrorCode },
          { status: 409 },
        );
      }
      if (docNow) {
        return NextResponse.json(
          { success: false, error: 'document_number' as RegisterErrorCode },
          { status: 409 },
        );
      }
    }

    if (msg.includes('User already registered') || msg.includes('email_already_registered')) {
      return NextResponse.json(
        { success: false, error: 'email' as RegisterErrorCode },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { success: false, error: 'unknown' as RegisterErrorCode, message: msg },
      { status: 500 },
    );
  }

  if (
    authData.user &&
    Array.isArray(authData.user.identities) &&
    authData.user.identities.length === 0
  ) {
    return NextResponse.json(
      { success: false, error: 'email' as RegisterErrorCode },
      { status: 409 },
    );
  }

  return NextResponse.json({ success: true, userId: authData.user?.id });
}
