import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { debug } from '@/lib/utils/debug';

const PROTECTED_PAGE_ROUTES = ['/home', '/profile', '/recharge'];

const PROTECTED_API_ROUTES = ['/api/bets', '/api/payu/create-payment'];

/** Rutas de admin que requieren sesión + rol admin. */
const ADMIN_ROUTES = ['/admin'];

/** Rutas públicas dentro del grupo /admin (no requieren auth). */
const ADMIN_PUBLIC_ROUTES = ['/admin/login'];

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.supabase.co https://*.payulatam.com https://*.google-analytics.com https://*.googletagmanager.com https://connect.facebook.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.payulatam.com https://*.google-analytics.com https://*.googletagmanager.com https://*.facebook.com https://*.facebook.net",
  "frame-src 'self' https://*.payulatam.com https://*.facebook.com",
  "frame-ancestors 'self'",
  "form-action 'self' https://*.payulatam.com",
  "base-uri 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

function isProtectedPage(pathname: string): boolean {
  if (pathname === '/recharge/success') return true;
  return PROTECTED_PAGE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

function isProtectedApi(pathname: string): boolean {
  return PROTECTED_API_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-DNS-Prefetch-Control', 'on');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('Content-Security-Policy', CSP_HEADER);
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload',
    );
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin public routes — allow without auth check
  const isAdminPublicRoute = ADMIN_PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (isAdminPublicRoute) {
    return applySecurityHeaders(NextResponse.next({ request: { headers: request.headers } }));
  }

  // Admin protected routes — require session + admin role
  const isAdminRoute = ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  const isProtected =
    isProtectedPage(pathname) || isProtectedApi(pathname) || isAdminRoute;

  if (!isProtected) {
    return applySecurityHeaders(NextResponse.next({ request: { headers: request.headers } }));
  }

  const cookies = request.cookies.getAll();
  debug('proxy: Request path:', pathname, {
    cookieCount: cookies.length,
    isProtected,
  });

  let supabaseResponse = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({
            request: { headers: request.headers },
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  debug('proxy: getUser() result:', {
    hasUser: !!user,
    userId: user?.id,
    error: error?.message,
  });

  if (error || !user) {
    if (isProtectedApi(pathname)) {
      return applySecurityHeaders(
        NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 }),
      );
    }
    if (isAdminRoute) {
      const loginUrl = new URL('/admin/login', request.url);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }
    const redirectUrl = new URL('/', request.url);
    return applySecurityHeaders(NextResponse.redirect(redirectUrl));
  }

  // Admin routes: verify role
  if (isAdminRoute) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      const loginUrl = new URL('/admin/login', request.url);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }
  }

  return applySecurityHeaders(supabaseResponse);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
