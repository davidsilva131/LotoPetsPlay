# ADR-003: Clasificación de tipos en domain/entities

**Fecha:** 2026-06-12
**Estado:** Aprobado
**Sprint:** 3

---

## Contexto

`src/domain/entities/` contiene 16 archivos. De estos, solo 6 representan entidades persistibles en Supabase. Los demás son DTOs, tipos compartidos o configuración que no pertenecen a la capa de dominio.

## Decisión

Clasificar cada tipo y mover a su ubicación correcta:

### Entidades persistibles (permanecen en `domain/entities/`)

| Archivo            | Entidad       | Tabla Supabase                        |
| ------------------ | ------------- | ------------------------------------- |
| `Animal.ts`        | Animal        | `animals`                             |
| `Bet.ts`           | Bet           | `bets`                                |
| `ExchangeRate.ts`  | ExchangeRate  | `exchange_rates`                      |
| `GameRound.ts`     | GameRound     | `game_rounds`                         |
| `User.ts`          | User          | `users`                               |
| `SocialNetwork.ts` | SocialNetwork | `social_networks` (o config estática) |

### DTOs (mover a `application/dto/`)

| Archivo               | DTOs                                                           | Destino                                         |
| --------------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| `LoginCredentials.ts` | `LoginCredentials`                                             | `application/dto/auth/login-credentials.dto.ts` |
| `PasswordReset.ts`    | `PasswordResetRequest`, `PasswordResetData`                    | `application/dto/auth/password-reset.dto.ts`    |
| `RegisterData.ts`     | `RegisterData`, `DocumentType`                                 | `application/dto/auth/register-data.dto.ts`     |
| `BetRequests.ts`      | `PlaceBetRequest`, `PlaceBetResponse`, `MultipleBetItem`, etc. | `application/dto/betting/bet-requests.dto.ts`   |
| `BetHistory.ts`       | `BetHistoryItem`, `BetHistoryFilters`                          | `application/dto/betting/bet-history.dto.ts`    |

### Tipos compartidos (mover a `lib/types/`)

| Archivo          | Tipo                                     | Destino                   |
| ---------------- | ---------------------------------------- | ------------------------- |
| `Pagination.ts`  | `PaginatedResponse<T>`                   | `lib/types/pagination.ts` |
| `AuthSession.ts` | `AuthSession`, `AuthSessionUserMetadata` | `lib/types/auth.ts`       |
| `UserStats.ts`   | `UserStats`                              | `lib/types/stats.ts`      |
| `BetSettings.ts` | `GameSettings`                           | `lib/types/game.ts`       |

### DocumentType (enum compartido)

`DocumentType` se mantiene en `domain/entities/` como value object compartido (es un enumerado de dominio, no un DTO).

## Consecuencias

### Positivas

- `domain/entities/` solo contiene entidades con lifecycle en DB
- Cada tipo tiene una ubicación que refleja su propósito
- Los DTOs pueden evolucionar independientemente de las entidades
- Menos confusión sobre qué importar y dónde

### Negativas

- Migración de imports en todo el proyecto
- Re-exports temporales para backward compat durante transición
- posibles breaking changes si se hace de golpe

### Estrategia de migración

1. Crear archivos nuevos en ubicación destino
2. Re-exports deprecated en lugar original
3. Migrar imports gradualmente (use-cases → repos → hooks → components → app)
4. Eliminar re-exports al final
