import { createBrowserClient, createServerClient } from '@supabase/ssr';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function createSupabaseStub(reason: string) {
  return new Proxy(
    {},
    {
      get() {
        throw new Error(`Supabase client is not configured: ${reason}`);
      },
    },
  ) as unknown as SupabaseClient;
}

// Bandera para verificar si Supabase está configurado
export const SUPABASE_CONFIGURED = Boolean(
  supabaseUrl && supabaseAnonKey && isValidHttpUrl(supabaseUrl),
);

// Lazy browser client - solo se crea cuando se necesita en el browser
// Evita que se evalúe durante SSR en Cloudflare Workers donde no existe document
let _supabaseClient: SupabaseClient | null = null;

function getBrowserClient(): SupabaseClient {
  if (_supabaseClient) return _supabaseClient;

  if (!SUPABASE_CONFIGURED) {
    return createSupabaseStub(
      !supabaseUrl
        ? 'NEXT_PUBLIC_SUPABASE_URL is missing'
        : !supabaseAnonKey
          ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing'
          : 'NEXT_PUBLIC_SUPABASE_URL must be a valid http(s) URL',
    );
  }

  _supabaseClient = createBrowserClient(supabaseUrl!, supabaseAnonKey!, {
    cookieOptions: {
      name: 'sb-auth-token',
      path: '/',
      sameSite: 'lax',
      secure: typeof window !== 'undefined' && window.location.protocol === 'https:',
    },
  });
  return _supabaseClient;
}

// Proxy que redirige todas las propiedades al cliente lazy
// Mantiene compatibilidad con código que importa `supabase` directamente
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop: string | symbol) {
    const client = getBrowserClient();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    if (typeof value === 'function') {
      return value.bind(client);
    }
    return value;
  },
});

// Lazy admin client - solo para server-side (API routes)
// Nunca debe llegar al browser porque expone la service-role key
let _supabaseAdmin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (_supabaseAdmin) return _supabaseAdmin;

  if (!SUPABASE_CONFIGURED) {
    return createSupabaseStub('Supabase not configured');
  }

  if (!supabaseServiceRoleKey) {
    return createSupabaseStub('SUPABASE_SERVICE_ROLE_KEY is missing');
  }

  _supabaseAdmin = createSupabaseClient(supabaseUrl!, supabaseServiceRoleKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return _supabaseAdmin;
}

// Deprecated: usar getSupabaseAdmin() directamente en su lugar
// Mantenemos este export para compatibilidad con código existente que ya importa supabaseAdmin
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop: string | symbol) {
    const client = getSupabaseAdmin();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    if (typeof value === 'function') {
      return value.bind(client);
    }
    return value;
  },
});

// Helper para crear cliente server-side con cookie adapter
export function createServerClientWithCookies(cookies: {
  getAll: () => { name: string; value: string }[];
  setAll: (
    cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[],
  ) => void;
}) {
  if (!SUPABASE_CONFIGURED) {
    return createSupabaseStub('Supabase not configured');
  }

  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll: cookies.getAll,
      setAll: cookies.setAll,
    },
  });
}

export async function GET(request: NextRequest) {
  try {
    const response = NextResponse.next();

    const supabase = createServerClientWithCookies({
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          // ✅ Deja que Next.js/Cloudflare manejen los flags correctamente
          response.cookies.set(name, value, options);
        });
      },
    });

    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      user: { id: user.id, email: user.email, created_at: user.created_at },
    });

  } catch {
    return NextResponse.json({ authenticated: false, user: null }, { status: 500 });
  }
}

// Función helper para crear cliente en componentes (legacy, mantener compatibilidad)
export const createClient = () => getBrowserClient();
