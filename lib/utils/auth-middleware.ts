import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/src/infrastructure/config/supabase';

export async function authenticateRequest(
  request: NextRequest,
): Promise<{ userId: string } | NextResponse> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
  }

  const token = authHeader.split(' ')[1];

  try {
    const { data: userData, error: userError } = await getSupabaseAdmin().auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
    }
    return { userId: userData.user.id };
  } catch {
    return NextResponse.json({ success: false, error: 'Error de autenticación' }, { status: 401 });
  }
}
