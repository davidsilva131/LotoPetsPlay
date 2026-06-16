# Fase 5 — Fix Auth SignUp Circularidad

**Candidata:** #5 (Auth signUp: Circularidad vía HTTP)
**Riesgo:** Medio
**Esfuerto:** Bajo
**Dependencias:** Fase 1 completada (domain types)

---

## Problem Statement

`SupabaseAuthRepository.signUp()` hace `fetch('/api/auth/register')`. La API route crea su propio cliente Supabase admin independiente del que ya tiene el repository. El repository tiene un `supabase` instance que no se usa para signup. Esto crea una circularidad: client → repository → HTTP → API route → nuevo Supabase client. La lógica de registro está fragmentada entre repository y API route.

## Solution

Mover la lógica de registro al repository directamente, usando su propio instance de Supabase. Si se necesita el client admin para crear usuarios, inyectar el admin client en el repository (adapter pattern). Eliminar la API route `/api/auth/register`.

## User Stories

1. Como desarrollador, quiero que `SupabaseAuthRepository.signUp()` use su propio instance de Supabase en lugar de hacer fetch a `/api/auth/register`, para que no haya circularidad HTTP
2. Como desarrollador, quiero que la API route `/api/auth/register` se elimine, para que no haya dos caminos para el mismo flujo
3. Como desarrollador, quiero que el admin client de Supabase se inyecte en el repository (adapter pattern), para que no se cree un cliente independiente en la API route
4. Como desarrollador, quiero que el flujo de registro sea testeable sin levantar un server HTTP, para que los tests sean rápidos
5. Como desarrollador, quiero que `pnpm build` pase después de cada cambio, para que no haya regresiones
6. Como desarrollador, quiero que el barrel de API routes se actualice, para que no haya exports de endpoints eliminados

## Implementation Decisions

### Archivos a modificar

- `src/infrastructure/repositories/SupabaseAuthRepository.ts`: Reescribir `signUp()` para usar supabase directamente
- `src/infrastructure/config/supabase.ts`: Agregar export de `supabaseAdmin` (service role client)
- `app/api/auth/register/route.ts`: Eliminar
- `src/infrastructure/di/container.ts`: Actualizar si es necesario

### Nuevo adapter pattern

El repository recibirá el admin client como dependencia:

```ts
// En el constructor de SupabaseAuthRepository
constructor(
  private readonly supabaseClient: SupabaseClient,
  private readonly supabaseAdmin: SupabaseClient
) {}
```

O simplemente usar los clientes existentes de `infrastructure/config/supabase.ts` si ya están configurados.

### Lógica de registro a migrar

La API route actual hace:

1. Validar datos con Zod
2. Verificar si el email ya existe en `profiles`
3. Verificar si el document_number ya existe en `profiles`
4. Crear usuario con `supabaseAdmin.auth.admin.createUser()`
5. Insertar perfil en `profiles`
6. Retornar success

Todo esto se mueve al repository.

## Testing Decisions

### TDD Workflow

#### Step 1: Verificar config de supabase (RED → GREEN)

1. **RED:** Verificar que `infrastructure/config/supabase.ts` exporta `supabaseAdmin` (client con service role). Si no lo exporta, agregarlo.
2. **GREEN:** Verificar que el admin client está configurado correctamente.
3. **REFACTOR:** Ajustar si es necesario.

#### Step 2: Reescribir signUp en repository (RED → GREEN)

1. **RED:** Reescribir `SupabaseAuthRepository.signUp()` para:
   - Usar `supabaseAdmin.auth.admin.createUser()` en lugar de fetch
   - Verificar duplicados de email y document_number directamente en Supabase
   - Insertar perfil en `profiles`
   - Retornar `AuthSession`

   Escribir test:

   ```ts
   // src/infrastructure/repositories/__tests__/SupabaseAuthRepository.test.ts
   import { describe, it, expect, vi, beforeEach } from 'vitest';
   import { SupabaseAuthRepository } from '../SupabaseAuthRepository';

   vi.mock('@/infrastructure/config/supabase', () => ({
     supabase: { auth: { signInWithPassword: vi.fn(), signOut: vi.fn(), ... } },
     supabaseAdmin: { auth: { admin: { createUser: vi.fn() } }, from: vi.fn() }
   }));

   describe('SupabaseAuthRepository.signUp', () => {
     let repo: SupabaseAuthRepository;

     beforeEach(() => {
       repo = new SupabaseAuthRepository();
       vi.clearAllMocks();
     });

     it('crea usuario exitosamente', async () => {
       const mockCreateUser = vi.fn().mockResolvedValue({
         data: { user: { id: 'new-user', email: 'test@example.com', created_at: new Date().toISOString() } },
         error: null
       });
       const mockFrom = vi.fn().mockReturnValue({
         select: vi.fn().mockReturnThis(),
         eq: vi.fn().mockReturnThis(),
         single: vi.fn().mockResolvedValue({ data: null, error: null }),
         insert: vi.fn().mockResolvedValue({ error: null })
       });

       vi.mocked(require('@/infrastructure/config/supabase').supabaseAdmin.auth.admin.createUser).mockImplementation(mockCreateUser);
       vi.mocked(require('@/infrastructure/config/supabase').supabaseAdmin.from).mockImplementation(mockFrom);

       const result = await repo.signUp({
         firstName: 'Test',
         lastName: 'User',
         email: 'test@example.com',
         phoneNumber: '3001234567',
         documentType: 'CC',
         documentNumber: '1234567890',
         password: 'Password123!',
         confirmPassword: 'Password123!',
         isAdult: true
       });

       expect(result.userId).toBe('new-user');
       expect(result.email).toBe('test@example.com');
     });

     it('lanza error si el email ya existe', async () => {
       const mockFrom = vi.fn().mockReturnValue({
         select: vi.fn().mockReturnThis(),
         eq: vi.fn().mockReturnThis(),
         single: vi.fn().mockResolvedValue({ data: { id: 'existing-user' }, error: null })
       });

       vi.mocked(require('@/infrastructure/config/supabase').supabaseAdmin.from).mockImplementation(mockFrom);

       await expect(repo.signUp({
         firstName: 'Test',
         lastName: 'User',
         email: 'existing@example.com',
         phoneNumber: '3001234567',
         documentType: 'CC',
         documentNumber: '1234567890',
         password: 'Password123!',
         confirmPassword: 'Password123!',
         isAdult: true
       })).rejects.toThrow();
     });
   });
   ```

2. **GREEN:** Implementar la lógica de registro directamente en el repository.
3. **REFACTOR:** Ajustar error handling para usar `translateSupabaseError`.

#### Step 3: Eliminar API route (RED → GREEN)

1. **RED:** Eliminar `app/api/auth/register/route.ts`. Verificar si hay imports de este archivo en otros lugares.
2. **GREEN:** Verificar que `pnpm build` pasa.
3. **REFACTOR:** Limpiar barrel de API routes si existe.

#### Step 4: Actualizar container si es necesario (RED → GREEN)

1. **RED:** Si el constructor de `SupabaseAuthRepository` cambió, actualizar la instanciación en `container.ts`.
2. **GREEN:** Verificar que `pnpm build` pasa.
3. **REFACTOR:** Ajustar.

#### Step 5: Verificación final

1. Ejecutar `pnpm build` completo
2. Ejecutar todos los tests existentes
3. Verificar que no hay imports de `/api/auth/register` en el proyecto
4. Verificar que `SupabaseAuthRepository.signUp()` no hace fetch

### Criterios de aceptación

- [ ] `pnpm build` pasa sin errores
- [ ] Todos los tests existentes pasan
- [ ] `SupabaseAuthRepository.signUp()` usa supabase directamente
- [ ] API route `/api/auth/register` eliminada
- [ ] No hay fetch a `/api/auth/register` desde ningún lugar
- [ ] Tests de signUp escritos y pasando
- [ ] Container actualizado si es necesario

## Out of Scope

- Modificar la lógica de validación de registro (Zod schemas)
- Modificar el formulario de registro en el frontend
- Cambiar la estrategia de autenticación de Supabase
- Crear tests para el formulario de registro
- Modificar el flujo de confirmación de email

## Further Notes

- **Supabase Admin Client:** Se requiere `SUPABASE_SERVICE_ROLE_KEY` en `.env` para usar `auth.admin.createUser()`. Verificar que la variable de entorno existe.
- **Seguridad:** El admin client solo debe usarse en server-side (API routes, server components). Si el repository se usa en client-side, se necesita un proxy o server action.
- **Transición:** Se puede mantener la API route temporalmente mientras se valida el nuevo flujo, y eliminarla después.
- **Error handling:** Los errores de Supabase se traducen con `translateSupabaseError` (ya existe en `infrastructure/services/`).
