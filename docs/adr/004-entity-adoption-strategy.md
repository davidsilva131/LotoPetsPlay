# ADR-004: Estrategia de Adopción de Domain Entities

**Fecha:** 2026-06-12
**Estado:** Aprobado
**Sprint:** 3

---

## Contexto

Se crearon value objects (`Currency`, `Email`, `Password`, `DocumentNumber`) y entity classes (`UserEntity`, `BetEntity`, `DrawEntity`) en `src/domain/models/` y `src/domain/value-objects/`. El código existente usa interfaces planas en `src/domain/entities/`.

## Decisión

### Estrategia: Convivencia + Migración Gradual

Las interfaces legacy y las nuevas entities coexisten durante este sprint. La migración se hace caso por caso, priorizando puntos donde la lógica de negocio se beneficia de las entities.

### Criterios de adopción

1. **Adoptar `UserEntity`** donde se construye un `User` desde datos de persistencia
2. **Adoptar `BetEntity`** donde se valida estado de apuesta
3. **NO migrar** flujos que solo pasan datos (transporte puro) - `AuthSession` se queda como interface

### Puntos de adopción inmediatos

| Punto                                          | Acción                              | Razón                               |
| ---------------------------------------------- | ----------------------------------- | ----------------------------------- |
| `use-auth-session.ts:buildUserFromAuthSession` | Usar `UserEntity.fromPersistence()` | Centraliza construcción de User     |
| `use-auth-session.ts:fetchProfileAndSetUser`   | Mantener como está                  | Enriquecimiento con datos de perfil |
| `BetRepository`                                | No migrar aún                       | Solo transporta datos, sin lógica   |
| `AuthRepository`                               | No migrar                           | Retorna `AuthSession`, no `User`    |

### Puntos de adopción futuros (Sprint 4+)

- `BetEntity` en `PlaceBetUseCase` cuando se valide estado
- `DrawEntity` en `GameRoundRepository` cuando se valide sorteo
- Eliminar re-exports deprecated cuando no queden imports viejos

## Consecuencias

### Positivas

- Migración sin breaking changes
- Cada punto de adopción es independently verificable
- `toInterface()` permite backward compat gradual

### Negativas

- Dos formas de crear User durante transición
- Re-exports deprecated agregan ruido visual
- Requiere disciplina para no crear más objetos User ad-hoc

## Confirmación

- [x] `UserEntity.fromPersistence()` produce el mismo shape que `buildUserFromAuthSession`
- [x] `UserEntity.toInterface()` retorna `User` compatible con auth store
- [x] Tests existentes pasan sin cambios
