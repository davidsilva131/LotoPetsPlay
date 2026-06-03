import { NextRequest, NextResponse } from 'next/server';
import { createServerClientWithCookies } from '@/src/infrastructure/config/supabase';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClientWithCookies({
      getAll() {
        return request.cookies.getAll();
      },
      setAll(_cookies) {
        // Read-only, no need to set
      },
    });

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        created_at: user.created_at,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false, user: null }, { status: 500 });
  }
}
