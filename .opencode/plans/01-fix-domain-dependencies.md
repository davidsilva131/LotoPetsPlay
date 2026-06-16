# Fase 1 — Completar Migración ADR-003: Fix Domain → Application Dependencies

**Candidata:** #1 (Dominio → Aplicación: Dependencia Invertida)
**Riesgo:** Bajo
**Esfuerzo:** Medio
**Dependencias:** Ninguna (fase independiente)

---

## Problem Statement

La capa de dominio (`src/domain/`) importa desde la capa de aplicación (`src/application/dto/`), violando la regla de dependencias de Clean Architecture. 5 archivos de entidades en `domain/entities/` son re-exports deprecated que apuntan a DTOs de aplicación. Los repository interfaces `IAuthRepository` e `IBetRepository` importan DTOs de la capa de aplicación. Esto impide que el dominio sea independientemente compilable y testable.

ADR-003 ya clasificó estos archivos y aprobó la migración, pero no se ha completado.

## Solution

Completar la migración ADR-003: eliminar los 5 re-exports deprecated, mover tipos compartidos a `lib/types/`, definir tipos de dominio equivalentes en los repository interfaces, y limpiar el barrel `domain/entities/index.ts`.

## User Stories

1. Como desarrollador, quiero que `IAuthRepository` defina sus propios tipos de parámetro en `domain/` (no importe DTOs de `application/dto/`), para que la flecha de dependencia apunte hacia adentro
2. Como desarrollador, quiero que `IBetRepository` defina sus propios tipos de retorno en `domain/`, para que el dominio no dependa de la capa de aplicación
3. Como desarrollador, quiero eliminar los 5 archivos deprecated de `domain/entities/` (`BetHistory.ts`, `BetRequests.ts`, `Pagination.ts`, `LoginCredentials.ts`, `PasswordReset.ts`), para que no haya confusión sobre qué importar
4. Como desarrollador, quiero que `DocumentType` viva en su propio archivo en `domain/entities/DocumentType.ts`, para que no esté mezclado con un re-export deprecated en `RegisterData.ts`
5. Como desarrollador, quiero que `AuthSession.ts`, `UserStats.ts`, `BetSettings.ts` se mantengan en `domain/entities/` pero se exporten como tipos de dominio (no como compartidos), para que la capa de dominio sea más clara
6. Como desarrollador, quiero que el barrel `domain/entities/index.ts` solo re-exporte entidades reales y los nuevos tipos de dominio, para que no haya exports innecesarios
7. Como desarrollador, quiero que los tests existentes pasen sin cambios después de la migración, para que no haya regresiones

## Implementation Decisions

### Tipos de dominio a crear en `src/domain/types/`

Se crea un nuevo directorio `src/domain/types/` para los tipos que los repository interfaces necesitan. Estos tipos son equivalentes a los DTOs de aplicación pero pertenecen al dominio:

- `src/domain/types/auth.ts` — Tipos de auth para repository interfaces:
  - `LoginCredentials` (equivalente a `LoginCredentialsDTO`)
  - `RegisterData` (equivalente a `RegisterDataDTO`, sin `confirmPassword`)
  - `UserProfile` (equivalente a `UserProfileDTO`)

- `src/domain/types/betting.ts` — Tipos de betting para repository interfaces:
  - `PlaceBetInput` (equivalente a `PlaceBetInputDTO`)
  - `PlaceBetOutput` (equivalente a `PlaceBetOutputDTO`)
  - `PlaceMultipleBetsInput` (equivalente a `PlaceMultipleBetsInputDTO`)
  - `PlaceMultipleBetsOutput` (equivalente a `PlaceMultipleBetsOutputDTO`)
  - `BetHistoryItem` (equivalente a `BetHistoryItemDTO`)
  - `BetHistoryFilters` (equivalente a `BetHistoryFiltersDTO`)
  - `PaginatedResult<T>` (equivalente a `PaginatedResultDTO<T>`)

### Cambios en repository interfaces

- `IAuthRepository.ts`: Reemplazar imports de `@/application/dto/` por imports de `@/domain/types/`
- `IBetRepository.ts`: Reemplazar imports de `@/application/dto/` por imports de `@/domain/types/`

### Archivos a eliminar

- `src/domain/entities/BetHistory.ts` (re-export deprecated)
- `src/domain/entities/BetRequests.ts` (re-export deprecated)
- `src/domain/entities/Pagination.ts` (re-export deprecated)
- `src/domain/entities/LoginCredentials.ts` (re-export deprecated)
- `src/domain/entities/PasswordReset.ts` (re-export deprecated)
- `src/domain/entities/RegisterData.ts` (parcialmente deprecated — `DocumentType` se extrae a su propio archivo)

### Barrel update

- `src/domain/entities/index.ts`: Eliminar exports de los 5 archivos deprecated + RegisterData. Mantener solo entidades reales + DocumentType.

### Migración de imports

Todos los archivos que importan desde los 5 deprecated files deben actualizarse para importar desde la ubicación correcta:

- Si el archivo es un DTO → importar desde `@/application/dto/`
- Si es un tipo compartido → importar desde `@/lib/types/` o `@/domain/types/`
- Si es `DocumentType` → importar desde `@/domain/entities/DocumentType`

## Testing Decisions

### TDD Workflow

#### Step 1: Crear tipos de dominio (RED → GREEN)

1. **RED:** Crear `src/domain/types/auth.ts` con los tipos. Los tests existentes de `IAuthRepository` mock (en `lib/test/mock-repositories.ts`) deberían seguir funcionando porque los tipos son estructuralmente equivalentes.
2. **GREEN:** Verificar que `pnpm build` pasa con los nuevos tipos.
3. **REFACTOR:** Ajustar nombres si es necesario.

4. **RED:** Crear `src/domain/types/betting.ts` con los tipos.
5. **GREEN:** Verificar build.
6. **REFACTOR:** Ajustar.

#### Step 2: Actualizar repository interfaces (RED → GREEN)

1. **RED:** Actualizar `IAuthRepository.ts` para importar desde `@/domain/types/` en lugar de `@/application/dto/`. Los mocks existentes en `mock-repositories.ts` deben seguir funcionando (tipos estructuralmente equivalentes).
2. **GREEN:** Verificar que `pnpm build` pasa.
3. **REFACTOR:** Limpiar imports.

4. **RED:** Actualizar `IBetRepository.ts` de la misma forma.
5. **GREEN:** Verificar build.
6. **REFACTOR:** Limpiar.

#### Step 3: Extraer DocumentType (RED → GREEN)

1. **RED:** Crear `src/domain/entities/DocumentType.ts` con el enum `DocumentType` (actualmente vive en `RegisterData.ts`).
2. **GREEN:** Verificar que el enum se exporta correctamente.
3. **REFACTOR:** Actualizar `RegisterData.ts` para re-exportar desde `DocumentType.ts` (transición temporal).

#### Step 4: Eliminar deprecated files (RED → GREEN)

1. **RED:** Eliminar los 5 archivos deprecated uno por uno. Después de cada eliminación, buscar todos los imports rotos con `grep` y actualizarlos.
2. **GREEN:** Verificar que `pnpm build` pasa después de cada eliminación.
3. **REFACTOR:** Limpiar barrel `index.ts`.

#### Step 5: Verificación final

1. Ejecutar `pnpm build` completo
2. Ejecutar todos los tests existentes
3. Verificar que no hay imports desde `@/application/dto/` en `src/domain/`

### Archivos a testear

- `lib/test/mock-repositories.ts` — Verificar que los mocks siguen siendo compatibles con las interfaces actualizadas
- `src/domain/repositories/IAuthRepository.ts` — Verificar que el tipo compile
- `src/domain/repositories/IBetRepository.ts` — Verificar que el tipo compile
- Tests existentes de value objects y models — Deben pasar sin cambios

### Criterios de aceptación

- [ ] `pnpm build` pasa sin errores
- [ ] Todos los tests existentes pasan
- [ ] No hay imports desde `@/application/dto/` en `src/domain/`
- [ ] Los 5 archivos deprecated eliminados
- [ ] `DocumentType` en su propio archivo
- [ ] Barrel `domain/entities/index.ts` limpio

## Out of Scope

- Modificar la implementación de los repositories (solo se cambian los tipos)
- Modificar los use cases (solo se cambian los imports si es necesario)
- Modificar los hooks (solo se cambian los imports si es necesario)
- Crear nuevos tests (solo se verifican los existentes)
- Modificar la estructura de DTOs de aplicación

## Further Notes

- Los tipos de dominio son **estructuralmente equivalentes** a los DTOs de aplicación. La diferencia es la ubicación: los tipos de dominio pertenecen a `src/domain/types/` y los DTOs se quedan en `src/application/dto/`.
- La migración es **gradual**: se pueden crear los nuevos tipos primero, luego actualizar los repository interfaces, y finalmente eliminar los deprecated.
- ADR-003 ya aprobó esta dirección. Esta fase es la implementación de lo decidido.
