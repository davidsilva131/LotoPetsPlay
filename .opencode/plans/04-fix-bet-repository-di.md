# Fase 4 — Fix BetRepository DI Cleanup

**Candidata:** #4 (BetRepository: Doble Export y Bypass del Container)
**Riesgo:** Bajo
**Esfuerzo:** Bajo
**Dependencias:** Ninguna (fase independiente)

---

## Problem Statement

`BetRepository` se exporta desde dos lugares: `container.ts` (línea 45) y desde `BetRepository.ts` (línea 296, `export const betRepository`). Las API routes importan directamente de `BetRepository.ts`, bypassing el container. Esto rompe el patrón DI: el container existe pero no se usa consistentemente. Hay dos caminos para obtener la misma instancia.

## Solution

Eliminar el export directo de `BetRepository.ts`. Todas las importaciones deben pasar por `container.ts`. Para API routes, importar desde el container.

## User Stories

1. Como desarrollador, quiero que `betRepository` solo se exporte desde `container.ts`, para que haya un solo punto de obtención
2. Como desarrollador, quiero eliminar el `export const betRepository` del archivo `BetRepository.ts`, para que no haya bypass del container
3. Como desarrollador, quiero que `app/api/bets/route.ts` importe desde el container en lugar de directamente de `BetRepository.ts`, para que se use el DI pattern
4. Como desarrollador, quiero que `app/api/bets/multiple/route.ts` importe desde el container, para que sea consistente
5. Como desarrollador, quiero que `pnpm build` pase después de cada cambio, para que no haya regresiones
6. Como desarrollador, quiero que los tests existentes de API routes (si existen) se actualicen, para que los mocks sean consistentes

## Implementation Decisions

### Archivos a modificar

- `src/infrastructure/repositories/BetRepository.ts`: Eliminar línea 296 (`export const betRepository = new BetRepository()`)
- `app/api/bets/route.ts`: Cambiar import de `@/infrastructure/repositories/BetRepository` a `import { betRepository } from '@/infrastructure/di/container'`
- `app/api/bets/multiple/route.ts`: Cambiar import de `@/infrastructure/repositories/BetRepository` a `import { betRepository } from '@/infrastructure/di/container'`

### Verificación de imports

Buscar todos los archivos que importan `betRepository` directamente desde `BetRepository.ts` y actualizarlos.

## Testing Decisions

### TDD Workflow

#### Step 1: Identificar imports rotos (RED)

1. **RED:** Buscar con grep todos los archivos que importan desde `BetRepository.ts` directamente:
   ```
   grep -r "from.*BetRepository" --include="*.ts" --include="*.tsx"
   ```
2. Documentar la lista de archivos encontrados.

#### Step 2: Actualizar imports (GREEN)

1. **GREEN:** Para cada archivo encontrado, cambiar el import para que venga desde `container.ts`.
2. Verificar que `pnpm build` pasa.

#### Step 3: Eliminar export directo (RED → GREEN)

1. **RED:** Eliminar `export const betRepository = new BetRepository()` de `BetRepository.ts`. Si hay imports rotos, el build fallará.
2. **GREEN:** Verificar que `pnpm build` pasa (todos los imports ya apuntan al container).
3. **REFACTOR:** Limpiar el archivo `BetRepository.ts` si es necesario.

#### Step 4: Tests de API routes (RED → GREEN)

1. **RED:** Si existen tests de API routes, verificar que los mocks apuntan al container. Si no existen, crear tests básicos:

   ```ts
   // app/api/bets/__tests__/route.test.ts
   import { describe, it, expect, vi, beforeEach } from 'vitest';
   import { GET } from '../route';

   vi.mock('@/infrastructure/di/container', () => ({
     betRepository: { getUserBetHistory: vi.fn() },
   }));

   describe('GET /api/bets', () => {
     it('retorna bet history del repository', async () => {
       const mockData = { data: [], total: 0 };
       vi.mocked(
         require('@/infrastructure/di/container').betRepository.getUserBetHistory,
       ).mockResolvedValue(mockData);

       const request = new Request('http://localhost/api/bets?userId=user-1');
       const response = await GET(request);
       const body = await response.json();

       expect(response.status).toBe(200);
       expect(body).toEqual(mockData);
     });
   });
   ```

2. **GREEN:** Implementar el test y verificar que pasa.
3. **REFACTOR:** Ajustar.

#### Step 5: Verificación final

1. Ejecutar `pnpm build` completo
2. Ejecutar todos los tests existentes
3. Verificar que no hay imports de `betRepository` desde `BetRepository.ts`

### Criterios de aceptación

- [ ] `pnpm build` pasa sin errores
- [ ] Todos los tests existentes pasan
- [ ] `betRepository` solo se exporta desde `container.ts`
- [ ] API routes importan desde el container
- [ ] No hay imports directos de `BetRepository.ts` para la instancia

## Out of Scope

- Modificar la lógica del BetRepository
- Modificar la lógica de las API routes
- Crear un framework de DI más robusto
- Modificar otros repositories que ya usan el container correctamente

## Further Notes

- Esta es la fase más rápida y de menor riesgo. Se puede hacer en 15-30 minutos.
- El cambio es puramente de import paths — no hay cambio de comportamiento.
- Después de esta fase, todos los repositories se obtienen desde el container de forma consistente.
