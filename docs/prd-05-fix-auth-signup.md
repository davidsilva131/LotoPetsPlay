# PRD-05: Fix Auth SignUp Circularidad

**Fecha:** 2026-06-16
**Estado:** Draft
**Riesgo:** Medio
**Esfuerzo:** Bajo

---

## Zoom-out: Mapa del territorio

```
Browser / Client
└── register-modal.tsx
    └── onRegister(data)
        └── auth-buttons.tsx:handleRegister
            └── registerUserUseCase.execute(data)
                └── authRepository.signUp(data)
                    └── fetch('/api/auth/register')        ← HTTP al mismo server
                        └── app/api/auth/register/route.ts
                            ├── createClient(anon)          ← cliente propio #1
                            ├── createClient(admin)         ← cliente propio #2
                            ├── Verificar duplicados
                            ├── auth.signUp()               ← crea usuario
                            └── return result
```

**Problema de seguridad:** El flujo actual usa HTTP para escalar privilegios. El repository (browser) no puede usar `supabaseAdmin` directamente porque expondría la `SUPABASE_SERVICE_ROLE_KEY`. La API route es el proxy que permite usar el admin key en server-side.

**Esto NO es una circularidad real** — es un patrón Proxy/API route válido. La "circularidad" es que el browser hace fetch a su propio server, que es exactamente lo que Next.js API routes están diseñadas para hacer. Sin embargo, hay 2 problemas reales:

1. **Clientes duplicados** — La API route crea sus propios clientes Supabase (`createSupabaseClient`) en vez de reutilizar los de `infrastructure/config/supabase.ts`
2. **Lógica fragmentada** — La validación de duplicados y el error handling están repartidos entre repository y API route

---

## Opciones de solución

### Opción A: Mantener API route, limpiar clientes duplicados (Recomendada)

Mantener la API route pero hacerla importar los clientes desde `infrastructure/config/supabase.ts` en vez de crear los suyos propios. El repository se queda igual (fetch al API).

```
authRepository.signUp()
    └── fetch('/api/auth/register')
        └── API route (server)
            ├── import { supabaseAdmin } from config    ← reutiliza cliente
            ├── import { supabase } from config         ← reutiliza cliente
            ├── Verificar duplicados (supabaseAdmin)
            ├── auth.signUp() (supabase - anon)
            └── return result
```

**Pros:** Mínimo riesgo, no cambia la arquitectura, resuelve duplicación de clientes
**Contras:** Sigue habiendo HTTP round-trip

### Opción B: Server Action (Ideal pero más cambio)

Convertir el registro a Server Action. El Server Action es server-side, puede usar `supabaseAdmin` de forma segura, y se llama directamente desde el componente sin HTTP adicional.

```ts
// app/actions/register.ts
'use server';
export async function registerUser(data: RegisterData): Promise<RegisterUserResult> {
  const admin = getSupabaseAdmin();
  // ... verify duplicates, create user ...
}
```

**Pros:** Sin HTTP round-trip, sin clientes duplicados, patrón moderno Next.js
**Contras:** No se usa en el proyecto actualmente, más cambio arquitectónico

### Opción C: Mover lógica al repository (NO RECOMENDADA)

Mover la lógica de `auth.signUp()` + verificación de duplicados al `SupabaseAuthRepository`. El repository se ejecuta en el browser y tendría acceso a `supabaseAdmin`.

**Contras:** ❌ **Inseguro** — `supabaseAdmin` expone la `SUPABASE_SERVICE_ROLE_KEY` al browser. La clave de servicio permite administrar todos los usuarios y datos de Supabase.

---

## Decisión recomendada

**Opción A** — Es el cambio más seguro y pragmático. Resuelve la duplicación de clientes sin exponer el admin key al browser ni requerir cambios arquitectónicos grandes.

---

## User Stories

1. Como desarrollador, quiero que la API route `/api/auth/register` reutilice los clientes de `infrastructure/config/supabase.ts`, para que no haya clientes Supabase duplicados
2. Como desarrollador, quiero que `SupabaseAuthRepository` se quede como está (fetch a API route), para que no se exponga el admin key al browser
3. Como desarrollador, quiero que el barrel de API routes se actualice si es necesario, para que no haya exports muertos
4. Como desarrollador, quiero que `pnpm build` pase después de cada cambio, para que no haya regresiones

---

## Implementation Decisions

### Archivos a modificar

- `app/api/auth/register/route.ts`: Reemplazar `createSupabaseClient()` por `getSupabaseAdmin()` y `supabase` desde `@/infrastructure/config/supabase`
- `src/infrastructure/repositories/SupabaseAuthRepository.ts`: Sin cambios (se queda con fetch)
- `src/infrastructure/config/supabase.ts`: Ya exporta `supabase` y `getSupabaseAdmin` — sin cambios

### Cambios en la API route

**Antes:**

```ts
const admin = createSupabaseClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const supabase = createSupabaseClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
```

**Después:**

```ts
const supabase = (await import('@/infrastructure/config/supabase')).supabase;
const admin = (await import('@/infrastructure/config/supabase')).getSupabaseAdmin();
```

O mejor, import estático:

```ts
import { supabase, getSupabaseAdmin } from '@/infrastructure/config/supabase';
const admin = getSupabaseAdmin();
```

### Eliminación de código muerto en API route

Eliminar:

- Función `json()` — reemplazar por `NextResponse.json()` directo
- `isValidHttpUrl()` — ya no se necesita porque el cliente config ya valida
- Variables `supabaseUrl`, `anonKey`, `serviceRoleKey` — ya no se necesitan
- Todo el bloque de validación de config faltante — ya está en `getSupabaseAdmin()`

---

## Testing Decisions

### TDD Workflow

#### Step 1: Escribir test de API route (RED)

Verificar que la API route funciona con los clientes compartidos:

```ts
// app/api/auth/register/__tests__/route.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../route';

vi.mock('@/infrastructure/config/supabase', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
    },
  },
  getSupabaseAdmin: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(),
        })),
      })),
    })),
  })),
}));

describe('POST /api/auth/register', () => {
  it('crea usuario exitosamente', async () => {
    const { supabase } = await import('@/infrastructure/config/supabase');
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { user: { id: 'new-user', identities: [{}] } },
      error: null,
    });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'Password123!',
        phoneNumber: '3001234567',
        documentType: 'CC',
        documentNumber: '1234567890',
        isAdult: true,
      }),
    });

    const response = await POST(request);
    const body = await response.json();
    expect(body.success).toBe(true);
  });
});
```

#### Step 2: Actualizar API route (GREEN)

Modificar la route para importar desde `@/infrastructure/config/supabase`.

#### Step 3: Verificar build + tests

- `pnpm build` pasa
- Tests existentes pasan
- Nuevo test de API route pasa

---

## Criterios de aceptación

- [ ] `pnpm build` pasa sin errores
- [ ] Todos los tests existentes pasan
- [ ] API route usa `supabase` y `getSupabaseAdmin()` de `@/infrastructure/config/supabase`
- [ ] Código muerto eliminado de API route (validación de URL, creación de clientes, función `json()`)
- [ ] `SupabaseAuthRepository` sin cambios (sigue usando fetch)
- [ ] No hay claves de servicio expuestas al browser

---

## Out of Scope

- Cambiar el patrón de auth (no migramos a Server Actions)
- Modificar el formulario de registro en el frontend
- Modificar `SupabaseAuthRepository`
- Cambiar el flujo de confirmación de email
- Eliminar la API route (se mantiene como proxy server-side)

---

## Further Notes

- **Seguridad primero:** `getSupabaseAdmin()` solo funciona en server-side (lanza error si se llama desde browser). Mantener la API route como proxy es la forma correcta de escalar privilegios.
- **Alternativa futura:** Si se quiere eliminar el HTTP round-trip, migrar a Server Actions (Next.js 16). Esto permitiría llamar `registerUserUseCase.execute()` directamente desde el componente sin fetch.
- **No hay archivos de Fase 5 pendientes** en el repo — el plan está listo para ejecutar.
