# Fase 3 — Hooks como Data Access Layer

**Candidata:** #3 (Hooks como Data Access Layer Real)
**Riesgo:** Alto
**Esfuerto:** Alto
**Dependencias:** Fase 1 completada (domain types), Fase 2 completada (use cases limpiados)

---

## Problem Statement

6 hooks acceden Supabase directamente desde `infrastructure/config/supabase.ts`, sin interfaz, sin repository, sin seam de testeo. `use-game-round.ts` (304 líneas) define su propio tipo `GameRound` que difiere de la entidad de dominio. `use-place-bet.ts` (279 líneas) es simultáneamente un suscriptor de realtime, un llamador de API, un consumidor de repository y un manager de estado. `GameRoundRepository` existe pero no se usa para las queries actuales — el hook hace las consultas directamente.

No hay forma de testear estos hooks sin mockear toda la instancia de Supabase.

## Solution

Definir ports (interfaces) en `domain/repositories/` para cada flujo de datos, implementar adapters Supabase para producción e in-memory para tests, y migrar los hooks para usar los ports en lugar de Supabase directo.

## User Stories

1. Como desarrollador, quiero definir un port `IGameRoundQueryPort` en `domain/repositories/`, para que los hooks tengan una interfaz testable para queries de rondas
2. Como desarrollador, quiero implementar un adapter Supabase para `IGameRoundQueryPort`, para que la producción use Supabase
3. Como desarrollador, quiero implementar un adapter in-memory para `IGameRoundQueryPort`, para que los hooks sean testeables sin Supabase
4. Como desarrollador, quiero que `use-game-round.ts` use el port en lugar de importar supabase directamente, para que tenga un seam de testeo
5. Como desarrollador, quiero que `use-game-round.ts` deje de definir su propio tipo `GameRound` (shadow type), para que use la entidad de dominio
6. Como desarrollador, quiero definir un port `IBalancePort` en `domain/repositories/`, para que `use-balance-realtime.ts` tenga una interfaz testable
7. Como desarrollador, quiero implementar adapter Supabase e in-memory para `IBalancePort`, para que el balance sea testeable
8. Como desarrollador, quiero que `use-balance-realtime.ts` use el port en lugar de hacer queries directas a Supabase, para que no reconstruya el objeto User manualmente
9. Como desarrollador, quiero que `use-place-bet.ts` use el bet repository a través del container en lugar de hacer fetch a `/api/bets`, para que la lógica de apuestas esté concentrada
10. Como desarrollador, quiero que `use-winners-history.ts` use el port de game rounds en lugar de supabase directo, para que tenga seam de testeo
11. Como desarrollador, quiero que `use-online-users.ts` y `use-bfcache.ts` usen el port de realtime en lugar de supabase directo, para que sean testeables
12. Como desarrollador, quiero que todos los hooks que usaban supabase directo migren al port, para que no haya imports directos de supabase en hooks
13. Como desarrollador, quiero que el container provea los adapters en producción, para que los hooks reciban dependencias via injection
14. Como desarrollador, quiero tests para cada hook migrado usando adapters in-memory, para que los flujos core del juego sean testeables

## Implementation Decisions

### Ports a definir en `src/domain/repositories/`

#### `IGameRoundQueryPort`

```ts
interface IGameRoundQueryPort {
  getLatestWinners(limit: number): Promise<GameRound[]>;
  getCurrentRound(): Promise<GameRound | null>;
  getRoundById(id: string): Promise<GameRound | null>;
  subscribeToRoundChanges(callback: (round: GameRound) => void): () => void;
}
```

#### `IBalancePort`

```ts
interface IBalancePort {
  getBalance(userId: string): Promise<{ balance: number; balance_ves: number }>;
  subscribeToBalanceChanges(
    userId: string,
    callback: (balance: { balance: number; balance_ves: number }) => void,
  ): () => void;
}
```

#### `IRealtimePort` (opcional, para suscripciones compartidas)

```ts
interface IRealtimePort {
  subscribe(channel: string, event: string, callback: (payload: unknown) => void): () => void;
}
```

### Adapters a implementar

En `src/infrastructure/repositories/`:

- `SupabaseGameRoundAdapter.ts` — Implementa `IGameRoundQueryPort` usando supabase.from('game_rounds'), supabase.channel(), etc.
- `InMemoryGameRoundAdapter.ts` — Implementa `IGameRoundQueryPort` con datos en memoria para tests
- `SupabaseBalanceAdapter.ts` — Implementa `IBalancePort` usando supabase.from('profiles')
- `InMemoryBalanceAdapter.ts` — Implementa `IBalancePort` con datos en memoria para tests

### Container updates

- `src/infrastructure/di/container.ts`: Instanciar adapters Supabase y exportarlos para hooks
- Los hooks reciben los ports como parámetros (o vía context)

### Hook migration strategy

Para cada hook que usa supabase directamente:

1. **Extraer la lógica de Supabase** al adapter correspondiente
2. **Reemplazar imports de supabase** por imports del port
3. **Eliminar el shadow type** si existe (usar entidad de dominio)
4. **Inyectar el port** via parámetro del hook o context

### Archivos a modificar

| Hook                      | Puerto                                   | Adapter                    |
| ------------------------- | ---------------------------------------- | -------------------------- |
| `use-game-round.ts`       | `IGameRoundQueryPort`                    | `SupabaseGameRoundAdapter` |
| `use-place-bet.ts`        | `IBetRepository` + `IGameRoundQueryPort` | Containers                 |
| `use-winners-history.ts`  | `IGameRoundQueryPort`                    | `SupabaseGameRoundAdapter` |
| `use-balance-realtime.ts` | `IBalancePort`                           | `SupabaseBalanceAdapter`   |
| `use-online-users.ts`     | `IRealtimePort`                          | `SupabaseRealtimeAdapter`  |
| `use-bfcache.ts`          | `IAuthSessionRepository`                 | Container                  |

## Testing Decisions

### TDD Workflow

#### Step 1: Definir ports (RED → GREEN)

1. **RED:** Crear `src/domain/repositories/IGameRoundQueryPort.ts` con la interfaz. El archivo no compilará porque no hay implementación.
2. **GREEN:** Crear `src/domain/repositories/IBalancePort.ts`. Verificar que los tipos compilan.
3. **REFACTOR:** Agrupar en el barrel `domain/repositories/index.ts`.

#### Step 2: In-memory adapters (RED → GREEN)

1. **RED:** Crear `src/infrastructure/repositories/InMemoryGameRoundAdapter.ts` con datos hardcodeados para tests. Escribir test:

   ```ts
   // src/infrastructure/repositories/__tests__/InMemoryGameRoundAdapter.test.ts
   import { describe, it, expect, vi } from 'vitest';
   import { InMemoryGameRoundAdapter } from '../InMemoryGameRoundAdapter';

   describe('InMemoryGameRoundAdapter', () => {
     it('retorna game rounds predefinidos', async () => {
       const adapter = new InMemoryGameRoundAdapter();
       const rounds = await adapter.getLatestWinners(4);
       expect(rounds.length).toBeGreaterThan(0);
     });

     it('respeta el limit', async () => {
       const adapter = new InMemoryGameRoundAdapter();
       const rounds = await adapter.getLatestWinners(2);
       expect(rounds.length).toBeLessThanOrEqual(2);
     });

     it('subscribeToRoundChanges retorna función de cleanup', () => {
       const adapter = new InMemoryGameRoundAdapter();
       const cleanup = adapter.subscribeToRoundChanges(() => {});
       expect(typeof cleanup).toBe('function');
       cleanup();
     });
   });
   ```

2. **GREEN:** Implementar el adapter in-memory.
3. **REFACTOR:** Ajustar.

4. **RED:** Crear `InMemoryBalanceAdapter` con test similar.
5. **GREEN:** Implementar.
6. **REFACTOR:** Ajustar.

#### Step 3: Supabase adapters (RED → GREEN)

1. **RED:** Crear `SupabaseGameRoundAdapter.ts` que encapsule la lógica actual de `use-game-round.ts` (queries a Supabase, suscripciones). Escribir test con mock de Supabase:

   ```ts
   // src/infrastructure/repositories/__tests__/SupabaseGameRoundAdapter.test.ts
   import { describe, it, expect, vi, beforeEach } from 'vitest';
   import { SupabaseGameRoundAdapter } from '../SupabaseGameRoundAdapter';

   vi.mock('@/infrastructure/config/supabase', () => ({
     supabase: { from: vi.fn(), channel: vi.fn() },
   }));

   describe('SupabaseGameRoundAdapter', () => {
     let adapter: SupabaseGameRoundAdapter;

     beforeEach(() => {
       adapter = new SupabaseGameRoundAdapter();
       vi.clearAllMocks();
     });

     it('getLatestWinners consulta game_rounds', async () => {
       const mockSelect = vi.fn().mockReturnThis();
       const mockOrder = vi.fn().mockReturnThis();
       const mockLimit = vi.fn().mockResolvedValue({ data: [], error: null });
       vi.mocked(require('@/infrastructure/config/supabase').supabase.from).mockReturnValue({
         select: mockSelect,
         order: mockOrder,
         limit: mockLimit,
       });

       await adapter.getLatestWinners(4);

       expect(require('@/infrastructure/config/supabase').supabase.from).toHaveBeenCalledWith(
         'game_rounds',
       );
     });
   });
   ```

2. **GREEN:** Implementar el adapter Supabase.
3. **REFACTOR:** Mover lógica de suscripciones.

4. **RED:** Crear `SupabaseBalanceAdapter` con test similar.
5. **GREEN:** Implementar.
6. **REFACTOR:** Ajustar.

#### Step 4: Migrar hooks (RED → GREEN)

Para cada hook:

1. **RED:** Modificar el hook para recibir el port como parámetro (o importar desde container). Eliminar imports directos de supabase.
2. **GREEN:** Verificar que `pnpm build` pasa y que el hook sigue funcionando.
3. **REFACTOR:** Eliminar shadow types, limpiar imports.

**Orden de migración:**

1. `use-balance-realtime.ts` (más simple, solo lectura)
2. `use-online-users.ts` (simple, suscripción)
3. `use-winners-history.ts` (medio, suscripción + transformación)
4. `use-game-round.ts` (complejo, queries + suscripciones + timer)
5. `use-place-bet.ts` (el más complejo, múltiples dependencias)
6. `use-bfcache.ts` (browser compat, usa auth session)

#### Step 5: Tests de hooks (RED → GREEN)

Para cada hook migrado, escribir test:

```ts
// lib/hooks/__tests__/use-game-round.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useGameRound } from '../use-game-round';
import { InMemoryGameRoundAdapter } from '@/src/infrastructure/repositories/InMemoryGameRoundAdapter';

describe('useGameRound', () => {
  it('carga el round actual al montar', async () => {
    const adapter = new InMemoryGameRoundAdapter();
    const { result } = renderHook(() => useGameRound(adapter));

    await waitFor(() => {
      expect(result.current.currentRound).not.toBeNull();
    });
  });

  it('retorna loading state inicialmente', () => {
    const adapter = new InMemoryGameRoundAdapter();
    const { result } = renderHook(() => useGameRound(adapter));

    expect(result.current.isLoading).toBe(true);
  });
});
```

#### Step 6: Verificación final

1. Ejecutar `pnpm build` completo
2. Ejecutar todos los tests existentes + nuevos
3. Verificar que no hay imports directos de supabase en hooks
4. Verificar que no hay shadow types en hooks
5. Verificar que los adapters in-memory pasan sus tests

### Archivos a testear

- `src/infrastructure/repositories/__tests__/InMemoryGameRoundAdapter.test.ts` (nuevo)
- `src/infrastructure/repositories/__tests__/InMemoryBalanceAdapter.test.ts` (nuevo)
- `src/infrastructure/repositories/__tests__/SupabaseGameRoundAdapter.test.ts` (nuevo)
- `src/infrastructure/repositories/__tests__/SupabaseBalanceAdapter.test.ts` (nuevo)
- `lib/hooks/__tests__/use-game-round.test.ts` (nuevo)
- `lib/hooks/__tests__/use-balance-realtime.test.ts` (nuevo)
- `lib/hooks/__tests__/use-place-bet.test.ts` (nuevo)
- Todos los tests existentes deben seguir pasando

### Criterios de aceptación

- [ ] `pnpm build` pasa sin errores
- [ ] Todos los tests existentes pasan
- [ ] Ports definidos: `IGameRoundQueryPort`, `IBalancePort`
- [ ] Adapters in-memory implementados y testeables
- [ ] Adapters Supabase implementados y testeables con mocks
- [ ] Hooks migrados (0 imports directos de supabase)
- [ ] Shadow types eliminados
- [ ] Container actualizado con adapters
- [ ] Tests de hooks con adapters in-memory

## Out of Scope

- Modificar la lógica de negocio de las queries (solo se reorganiza)
- Crear un framework de DI más robusto (se mantiene el container manual)
- Migrar componentes que usan supabase directamente (solo hooks)
- Modificar el sistema de pagos PayU
- Crear tests para componentes UI

## Further Notes

- **Spike recomendado:** Antes de migrar todos los hooks, hacer un spike con `use-balance-realtime.ts` (el más simple) para validar el patrón de ports & adapters.
- **Orden de migración:** Empezar por los hooks más simples y terminar por los más complejos. Cada migración es independiente.
- **Shadow type:** `use-game-round.ts` define un tipo `GameRound` con `status`, `start_time`, `end_time` que no existe en la entidad de dominio. Se necesita decidir si se extiende la entidad de dominio o se mapea en el adapter.
- **Supabase realtime:** Las suscripciones a Supabase channels son el patrón más complejo de migrar. El adapter debe encapsular la lógica de suscripción y desuscripción.
