import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { debug } from '@/lib/utils/debug';

/**
 * Proxy de autenticación y seguridad para Next.js 16+
 * Reemplaza el deprecated middleware.ts
 * Maneja cookies de forma robusta y verifica autenticación
 */
export async function proxy(request: NextRequest) {
  const protectedRoutes = ['/dashboard', '/settings', '/home', '/profile', '/recharge'];
  const isProtectedRoute = protectedRoutes.some((route) =>
    request.nextUrl.pathname.startsWith(route),
  );

  const cookies = request.cookies.getAll();
  debug('proxy: Request path:', request.nextUrl.pathname, {
    cookieCount: cookies.length,
    cookieNames: cookies.map((c) => c.name),
    isProtectedRoute,
  });

  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          const allCookies = request.cookies.getAll();
          debug('proxy: getAll called, returning:', allCookies.length, 'cookies');
          return allCookies;
        },
        setAll(cookiesToSet) {
          debug('proxy: setAll called with', cookiesToSet.length, 'cookies');
          cookiesToSet.forEach(({ name, value }) => {
            debug('proxy: Setting cookie:', name, { valueLength: value.length });
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  debug('proxy: Calling getUser()');
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  debug('proxy: getUser() result:', {
    hasUser: !!user,
    userId: user?.id,
    error: error?.message,
    errorStatus: error?.status,
  });

  if (isProtectedRoute && !user) {
    debug('proxy: No user, redirecting to /');
    const redirectUrl = new URL('/', request.url);
    return NextResponse.redirect(redirectUrl);
  }

  if (isProtectedRoute) {
    debug('proxy: User authenticated, allowing access to', request.nextUrl.pathname);
  }

  supabaseResponse.headers.set('X-DNS-Prefetch-Control', 'on');
  supabaseResponse.headers.set('X-Frame-Options', 'DENY');
  supabaseResponse.headers.set('X-Content-Type-Options', 'nosniff');
  supabaseResponse.headers.set('X-XSS-Protection', '1; mode=block');
  supabaseResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  supabaseResponse.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  supabaseResponse.headers.set('Content-Security-Policy', cspHeader);

  if (process.env.NODE_ENV === 'production') {
    supabaseResponse.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload',
    );
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
