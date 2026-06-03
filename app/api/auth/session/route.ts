import { NextRequest, NextResponse } from 'next/server';
import { createServerClientWithCookies } from '@/src/infrastructure/config/supabase';

export async function GET(request: NextRequest) {
  try {
    const responseHeaders = new Headers();

    const supabase = createServerClientWithCookies({
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          responseHeaders.append(
            'Set-Cookie',
            `${name}=${value}; Path=${options?.path ?? '/'}; SameSite=${options?.sameSite ?? 'Lax'}${options?.secure ? '; Secure' : ''}${options?.maxAge !== undefined ? `; Max-Age=${options.maxAge}` : ''}`,
          );
        });
      },
    });

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401, headers: responseHeaders },
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
          created_at: user.created_at,
        },
      },
      { headers: responseHeaders },
    );
  } catch {
    return NextResponse.json({ authenticated: false, user: null }, { status: 500 });
  }
}
