import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

/**
 * Middleware de protección para rutas de administración.
 *
 * Verifica que el usuario tenga:
 * 1. Una sesión válida de Supabase
 * 2. Rol 'admin' en la tabla profiles
 *
 * Rutas públicas dentro de /admin: /admin/login
 * Todas las demás rutas /admin/* requieren autenticación + rol admin.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Permitir acceso al login de admin sin autenticación
  if (pathname.startsWith('/admin/login')) {
    return NextResponse.next();
  }

  // Solo interceptar rutas /admin/*
  if (!pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  // Crear cliente Supabase con manejo de cookies SSR
  const response = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options as CookieOptions);
          });
        },
      },
    },
  );

  // Verificar sesión
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    // No autenticado → redirigir al login
    const loginUrl = new URL('/admin/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Verificar rol admin
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'admin') {
    // No es admin → redirigir al login
    const loginUrl = new URL('/admin/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Admin autenticado → permitir acceso
  return response;
}

// Configurar matcher para todas las rutas /admin/*
export const config = {
  matcher: ['/admin/:path*'],
};
