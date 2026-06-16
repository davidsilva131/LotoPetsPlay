# Fase 2 — Eliminar Use Cases Passthrough

**Candidata:** #2 (Use Cases Passthrough: Complejidad de Teatro)
**Riesgo:** Bajo
**Esfuerzo:** Medio
**Dependencias:** Fase 1 completada (domain types disponibles)

---

## Problem Statement

3 use cases son passthrough puros: `GetLatestGameRoundsUseCase`, `GetUserStatsUseCase`, y `GetSocialNetworksUseCase`. Su implementación es una línea (`return await repository.method()`). La interfaz de clase + interfaz de repositorio es tan compleja como la implementación. El test del use case solo verifica que llama al repository — no valida comportamiento real.

Además:

- `SocialNetworkRepository` retorna un array hardcodeado — la abstracción (interfaz + clase + barrel) existe para datos estáticos
- `UserStatsRepository` hace `fetch('/api/stats')` que a su vez consulta Supabase — un rodeo innecesario
- Los hooks que usaban estos use cases ya son la capa de orquestación real

## Solution

Eliminar los 3 use cases passthrough, eliminar `SocialNetworkRepository` (reemplazar por constante), corregir `UserStatsRepository` para consultar Supabase directamente, y actualizar hooks para llamar directamente a los repositories.

## User Stories

1. Como desarrollador, quiero eliminar `GetLatestGameRoundsUseCase` y su test, para que no haya complejidad de teatro
2. Como desarrollador, quiero eliminar `GetUserStatsUseCase` y su test, para que no haya complejidad de teatro
3. Como desarrollador, quiero eliminar `GetSocialNetworksUseCase` y su test, para que no haya complejidad de teatro
4. Como desarrollador, quiero que los hooks que usaban estos use cases llamen directamente al repository, para que haya una sola capa de indirección
5. Como desarrollador, quiero que el container deje de inyectar los 3 use cases eliminados, para que no haya código muerto
6. Como desarrollador, quiero que `SocialNetworkRepository` se reemplace por un archivo de constantes (`lib/data/social-networks.ts`), para que no haya abstracción innecesaria para datos estáticos
7. Como desarrollador, quiero que `ISocialNetworkRepository` e `IUserStatsRepository` se eliminen si ya no tienen implementación con seam real, para que no haya interfaces sin consumidores
8. Como desarrollador, quiero que `UserStatsRepository` consulte Supabase directamente (no vía `fetch('/api/stats')`), para que no haya rodeo innecesario
9. Como desarrollador, quiero que el barrel `application/use-cases/index.ts` se actualice, para que no haya exports de use cases eliminados
10. Como desarrollador, quiero que los mocks de repositories se actualicen, para que no haya mocks de interfaces eliminadas
11. Como desarrollador, quiero que `pnpm build` pase después de cada cambio, para que no haya regresiones

## Implementation Decisions

### Use Cases a eliminar

- `src/application/use-cases/GetLatestGameRoundsUseCase.ts`
- `src/application/use-cases/GetUserStatsUseCase.ts`
- `src/application/use-cases/GetSocialNetworksUseCase.ts`
- `src/application/use-cases/__tests__/GetLatestGameRoundsUseCase.test.ts`
- `src/application/use-cases/__tests__/GetUserStatsUseCase.test.ts`
- `src/application/use-cases/__tests__/GetSocialNetworksUseCase.test.ts`

### Repositories a modificar/eliminar

- `SocialNetworkRepository.ts` → Eliminar clase, reemplazar por constante
- `ISocialNetworkRepository.ts` → Eliminar interfaz
- `IUserStatsRepository.ts` → Eliminar interfaz (o mantener si se reutiliza)
- `UserStatsRepository.ts` → Reescribir para consultar Supabase directamente

### Nuevo archivo de constantes

- `lib/data/social-networks.ts` → Array de `SocialNetwork[]` con los datos hardcodeados actuales

### Container updates

- `src/infrastructure/di/container.ts`: Eliminar instanciación de los 3 use cases eliminados. Mantener repositories que siguen en uso.

### Hook updates

- `lib/hooks/use-user-stats.ts`: Cambiar de `getUserStatsUseCase.execute()` a `userStatsRepository.getUserStats()`
- Cualquier hook que consuma `getSocialNetworksUseCase`: importar directamente la constante de `lib/data/social-networks.ts`
- Cualquier hook que consuma `getLatestGameRoundsUseCase`: llamar directamente a `gameRoundRepository.getLatestWinners()`

### Mock updates

- `lib/test/mock-repositories.ts`: Eliminar `createMockUserStatsRepository` y `createMockSocialNetworkRepository` (ya no se necesitan)

## Testing Decisions

### TDD Workflow

#### Step 1: Social Networks → Constante (RED → GREEN)

1. **RED:** Crear `lib/data/social-networks.ts` con el array de datos hardcodeados. Escribir test:

   ```ts
   // lib/data/__tests__/social-networks.test.ts
   import { describe, it, expect } from 'vitest';
   import { SOCIAL_NETWORKS } from '../social-networks';

   describe('SOCIAL_NETWORKS', () => {
     it('contiene al menos 4 redes sociales', () => {
       expect(SOCIAL_NETWORKS.length).toBeGreaterThanOrEqual(4);
     });

     it('cada red tiene name, icon, url, ariaLabel', () => {
       SOCIAL_NETWORKS.forEach((network) => {
         expect(network).toHaveProperty('name');
         expect(network).toHaveProperty('icon');
         expect(network).toHaveProperty('url');
         expect(network).toHaveProperty('ariaLabel');
       });
     });
   });
   ```

2. **GREEN:** Crear el archivo de constantes que pase el test.
3. **REFACTOR:** Asegurar que el tipo es `SocialNetwork[]`.

#### Step 2: Actualizar hooks que consumen social networks (RED → GREEN)

1. **RED:** Buscar todos los hooks/componentes que importan `getSocialNetworksUseCase` o `ISocialNetworkRepository`. Actualizarlos para importar `SOCIAL_NETWORKS` directamente.
2. **GREEN:** Verificar `pnpm build`.
3. **REFACTOR:** Limpiar imports.

#### Step 3: UserStatsRepository → Supabase directo (RED → GREEN)

1. **RED:** Reescribir `UserStatsRepository` para consultar Supabase directamente (usar `supabase.from('profiles').select('id')` y contar). Escribir test:

   ```ts
   // src/infrastructure/repositories/__tests__/UserStatsRepository.test.ts
   import { describe, it, expect, vi, beforeEach } from 'vitest';
   import { UserStatsRepository } from '../UserStatsRepository';

   // Mock de supabase
   vi.mock('@/infrastructure/config/supabase', () => ({
     supabase: { from: vi.fn() },
   }));

   describe('UserStatsRepository', () => {
     let repo: UserStatsRepository;

     beforeEach(() => {
       repo = new UserStatsRepository();
       vi.clearAllMocks();
     });

     it('retorna totalUsers desde profiles', async () => {
       const mockSelect = vi
         .fn()
         .mockResolvedValue({ data: [{ id: '1' }, { id: '2' }], error: null });
       vi.mocked(require('@/infrastructure/config/supabase').supabase.from).mockReturnValue({
         select: mockSelect,
       });

       const result = await repo.getUserStats();

       expect(result.totalUsers).toBe(2);
     });

     it('retorna 0 en caso de error', async () => {
       const mockSelect = vi.fn().mockResolvedValue({ data: null, error: new Error('fail') });
       vi.mocked(require('@/infrastructure/config/supabase').supabase.from).mockReturnValue({
         select: mockSelect,
       });

       const result = await repo.getUserStats();

       expect(result.totalUsers).toBe(0);
     });
   });
   ```

2. **GREEN:** Implementar la consulta directa a Supabase.
3. **REFACTOR:** Ajustar error handling.

#### Step 4: Eliminar use cases y actualizar container (RED → GREEN)

1. **RED:** Eliminar los 3 use cases y sus tests. Actualizar el barrel `application/use-cases/index.ts`. Actualizar `container.ts` para eliminar las instancias.
2. **GREEN:** Verificar `pnpm build`.
3. **REFACTOR:** Limpiar imports rotos.

#### Step 5: Eliminar interfaces y mocks obsoletos (RED → GREEN)

1. **RED:** Eliminar `ISocialNetworkRepository.ts`, `IUserStatsRepository.ts`, `SocialNetworkRepository.ts`. Eliminar mocks correspondientes de `mock-repositories.ts`.
2. **GREEN:** Verificar `pnpm build` y que no hay imports rotos.
3. **REFACTOR:** Verificar que el barrel de repositories se actualiza.

#### Step 6: Verificación final

1. Ejecutar `pnpm build` completo
2. Ejecutar todos los tests existentes
3. Verificar que no hay imports de use cases eliminados

### Archivos a testear

- `lib/data/__tests__/social-networks.test.ts` (nuevo)
- `src/infrastructure/repositories/__tests__/UserStatsRepository.test.ts` (nuevo)
- Todos los tests existentes deben seguir pasando

### Criterios de aceptación

- [ ] `pnpm build` pasa sin errores
- [ ] Todos los tests existentes pasan
- [ ] 3 use cases eliminados + sus tests
- [ ] `SocialNetworkRepository` eliminado, datos en constante
- [ ] `UserStatsRepository` consulta Supabase directamente
- [ ] Container limpio (sin use cases muertos)
- [ ] Hooks actualizados para usar repositories directamente
- [ ] Mocks de interfaces eliminadas removidos

## Out of Scope

- Modificar la lógica de negocio de las queries
- Cambiar la estructura de tablas de Supabase
- Crear tests para hooks existentes que no se modifican
- Modificar el API route `/api/stats` (se puede eliminar después)

## Further Notes

- El `deletion test` confirma que estos use cases son pass-through: al eliminarlos, la complejidad desaparece (no reappears en otros lugares).
- La constante `SOCIAL_NETWORKS` se puede importar directamente en componentes — no necesita un repository.
- `UserStatsRepository` consulta Supabase directamente porque ya tiene acceso al cliente Supabase a través de la config.
