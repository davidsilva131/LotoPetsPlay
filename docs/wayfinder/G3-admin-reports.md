# G3 — Módulo de reportes del admin

> **Wayfinder ticket:** [F1shing-Bugs/LotoPetsPlay#203](https://github.com/F1shing-Bugs/LotoPetsPlay/issues/203)
> **Status:** resolved via grilling (2 rounds)
> **Date:** 2026-08-07
> **Drives:** ticket de implementación (a crear como T6)

## TL;DR

5 vistas, 1 sub-ruta de implementación derivada. Sin caché en v1 — la decisión de capa de caché app-wide es un ticket aparte (C1). Datos en histórico completo (live ∪ archive).

## 1. Lista de vistas (Q1)

| # | Ruta | Categoría | Contenido |
|---|---|---|---|
| 1 | `/admin/reports` | Operativo | **Dashboard** con 4 KPI cards |
| 2 | `/admin/reports/ventas` | Operativo | **Ventas** (todos los cortes dimensionales + ranking de taquilleros) |
| 3 | `/admin/reports/sorteos` | Operativo | **Sorteos / Animales** (top apostados, agotados) |
| 4 | `/admin/reports/cajas` | Operativo | **Cajas / Turnos** (estados + drill-down) |
| 5 | `/admin/reports/financiero` | Financiero | **Financiero** con tabs Ingresos · Premios · Gastos; neto en el header |

## 2. Filtros (Q2)

### Común (filter bar sticky arriba de cada vista de detalle)

| Filtro | Default | Comportamiento |
|---|---|---|
| Rango de fechas | Mes en curso | Presets: Hoy · 7d · Mes en curso · Mes anterior · Personalizado |
| Agencia (multi) | Todas | Lista de `locations.is_active = true` |
| Taquillero (multi) | Todos | Filtrado a `staff.role = 'taquilla_operator'` y `is_active = true` |

### Específicos por reporte

- **Ventas**: animal (multi), sorteo (multi), origen (`web | taquilla | todos`, default todos).
- **Sorteos**: animal (multi), sorteo (multi).
- **Cajas**: status (`open | closed | reconciled | voided`, default todos menos `voided`).
- **Financiero**: tipo controlado por la tab activa (Ingresos / Premios / Gastos); no se duplica.

### Estado serializado

Query string en la URL: `?from=...&to=...&agency=...&taquillero=...&animal=...&sorteo=...&origen=...&status=...`. La URL es compartible y el back/forward del browser funciona.

## 3. Formato por reporte (Q3)

| Vista | Header (totales) | Gráfico | Tabla | Drill-down | Export |
|---|---|---|---|---|---|
| **Dashboard** | — (los 4 KPI cards son el header) | — | — | Card click → navega al reporte con su filtro pre-aplicado | — |
| **Ventas** | Total VES, # tickets, ticket promedio | Línea de ventas por día, toggle: por agencia / por taquillero / global | shadcn Table, paginada 50/pág, sortable. **Ranking de taquilleros** como sub-tabla (top 10) con barras | Click fila → side panel con detalle de la apuesta | CSV |
| **Sorteos / Animales** | # rondas en rango, total apostado | Barras top 15 animales por ventas | shadcn Table, paginada 50/pág: por animal — total, # tickets, agotado sí/no, % vs umbral | Click fila → side panel con bets del animal en el rango; click ronda → detalle de la ronda | CSV |
| **Cajas / Turnos** | # turnos, # abiertos, # cerrados, # con varianza | — (la tabla es la vista) | shadcn Table, paginada 50/pág: taquillero, agencia, apertura, cierre, expected, real, varianza, status | Click fila → side panel con timeline de `cash_movements` del turno | CSV |
| **Financiero** (tabs) | **Neto** siempre visible (`Σ ingresos − Σ premios − Σ gastos` en el rango) | Línea del KPI activo (Ingresos / Premios / Gastos) por día | shadcn Table, paginada 50/pág: filas = día (o semana/mes si el rango es largo), columnas según tab | Click fila → side panel con las transacciones subyacentes | CSV |

### KPI cards del Dashboard

4 cards, grid `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`:

1. **Ventas hoy** (VES) — `sum(bets.bet_amount)` where `created_at::date = today`.
2. **Ventas del mes** (VES) — mismo, mes en curso.
3. **Cajas abiertas ahora** (#) — `count(shifts where status='open')`, en vivo.
4. **Varianzas pendientes** (#) — `count(shifts where status='closed' AND variance_review_pending=true)`.

### Primitivas de layout y charts (Q6)

- **KPI cards** en dashboard; sin gráficos.
- **shadcn Table** con paginación clásica (50/pág) en todas las vistas de detalle. Mismo patrón que T5 (Tickets del taquillero).
- **Recharts** (ya instalado en el home) para gráficos:
  - **Línea** para series temporales (ventas por día, ingresos/premios/gastos por día).
  - **Barras** para ranking (top taquilleros, top animales).
  - **Sin torta** (las proporciones son siempre "uno vs todos" o "distribución de N"; la torta miente con >5 categorías).
- **Export CSV** por reporte. **Sin PDF** en v1.
- **Drill-down** en shadcn `Sheet` lateral — no en nueva ruta, para mantener la filter bar viva.
- **Currency**: VES en todos los totales (consistente con la regla "POS opera en VES only"). Formato `Bs. 1.234,56`.

## 4. Real-time vs on-demand (Q4)

| Vista | Mecanismo | Razón |
|---|---|---|
| **Dashboard** | Polling 30s | KPIs stale por 30s es aceptable; realtime sería ruido |
| **Ventas** | Polling 30s | Refresh manual cuando el admin quiere el último |
| **Sorteos** | Polling 30s | Rounds cambian cada pocos minutos |
| **Cajas / Turnos** | **Realtime** vía Supabase Realtime sobre `shifts` (INSERT + UPDATE de `status`) | Caso de uso "ver quién está operando ahora". También dispara la KPI "Cajas abiertas" del dashboard |
| **Financiero** | On-demand (botón Refresh, sin polling) | Reportes financieros son snapshots por diseño |

Una sola subscripción realtime en el cliente admin (Server Component inicial + `supabase.channel` sobre `shifts`). Sin subscripciones a `bets` (sería demasiado ruido para un admin).

## 5. Performance y agregación (Q5)

### 5.1 Scope de datos

**Histórico completo**: el reporte lee de live ∪ archive.

| Tabla live | Tabla archive | View necesaria |
|---|---|---|
| `bets` | `bets_archive` | `all_bets` (al estilo `all_game_rounds`) — **a crear** |
| `game_rounds` | `game_rounds_archive` | `all_game_rounds` — ya existe |
| `winners` | — (no hay) | sin view |
| `cash_movements` | — (no hay) | sin view |
| `shifts` | — (no hay) | sin view |
| `balance_transactions` | `balance_transactions_archive` | no usada en reportes (los premios se leen de `winners`) |

Razón del histórico completo: **auditorías**. La regla "no se anulan tickets" no quita que el admin/auditor necesite ver apuestas de 2 años atrás para cruzar contra `audit_logs`.

### 5.2 Pre-agregación

Extender `daily_game_stats` (existe, vacía) con columnas adicionales. Cron diario (vía `pg_cron` o Edge Function) las popula.

Columnas nuevas:

```text
bets_amount_taquilla_ves  numeric  -- sum(bets.bet_amount where origin='taquilla' and date = ?)
bets_amount_web_ves       numeric  -- sum(bets.bet_amount where origin='web' and date = ?)
bets_count_taquilla       integer
bets_count_web            integer
payouts_taquilla_ves      numeric  -- sum(winners.win_amount join bets where origin='taquilla' and date = ?)
payouts_web_ves           numeric
shifts_opened             integer  -- count(shifts where date(opened_at) = ?)
shifts_closed             integer
shifts_with_variance      integer  -- count(shifts where abs(variance) > cash_tolerance and date(closed_at) = ?)
```

El Dashboard y la tab Ingresos de Financiero leen de `daily_game_stats` para agregados diarios+. Todo lo demás (drill-down, ranking, filtros por dimensión) lee de las tablas live.

### 5.3 Índices a crear/verificar

Encajan en T1 (ticket de schema audit + sync + gaps, todavía open). Si T1 ya tiene un PR abierto, se extraen a T7.

```text
bets(created_at, location_id)              -- filter bar común (rango + agencia)
bets(placed_by_staff_id, created_at)       -- ranking + filtro taquillero
bets(round_id, animal_number)              -- Sorteos / Animales drill-down
winners(created_at)                        -- Financiero tab Premios
winners(round_id)                          -- Sorteos drill-down
cash_movements(shift_id, type)             -- Cajas drill-down + Financiero tab Gastos
shifts(status, opened_at)                  -- Cajas vista + KPI Cajas abiertas
```

Sin estos índices las queries v1 se degradan a partir de ~100k bets.

### 5.4 Caché app-level

**Sin caché en v1 del módulo de reportes**. La decisión de capa de caché app-wide (estilo Redis) es **out of scope** para G3 — es un ticket aparte (C1) que decide el vendor y el alcance cross-cutting. Cuando C1 cierre, T6 adoptará la convención que C1 fije.

### 5.5 Paginación

shadcn `Table` con paginación clásica, 50/pág. Sin virtualización. Sin TanStack (T5 ya cerró esta decisión para Tickets).

## 6. Fuentes de datos

- **`all_bets`** (view a crear) — `bets ∪ bets_archive` con discriminador `data_source`.
- **`all_game_rounds`** (view existente) — `game_rounds ∪ game_rounds_archive` con `data_source`.
- **`winners`** — fuente canónica de premios.
- **`cash_movements`** — gastos: `type IN ('adjustment_out', 'withdrawal')`.
- **`shifts`** — cajas / turnos (sin archive).
- **`round_bet_stats`** — top apostados por animal dentro de cada ronda.
- **`game_settings`** — `key = 'animal_agotado_threshold'` para marcar agotados.
- **`staff`** — taquilleros, joined con `bets.placed_by_staff_id` y `shifts.staff_id`.
- **`locations`** — agencias, joined con `bets.location_id` y `shifts.location_id`.
- **`daily_game_stats`** (extendida) — KPIs del Dashboard y agregados diarios+.

## 7. Permisos

Pendiente de confirmar en una iteración de UX separada, no bloqueante para T6:

| Rol | Acceso sugerido |
|---|---|
| `admin_super` | Todas las vistas |
| `admin_financial` | Dashboard + Ventas + Financiero |
| `admin_viewer` | Todas las vistas, read-only |
| `taquilla_operator` | Sin acceso (los taquilleros no ven reportes del admin) |

Implementar via RLS en las queries que arme T6, o via un guard en el layout de `/admin/*`.

## 8. Tickets derivados (a crear al cerrar G3)

1. **T6** (`wayfinder:task`): Implementación del módulo de reportes del admin. Sin bloqueos estrictos; puede arrancar en paralelo a T1. Cuando C1 cierre, T6 adopta la convención.
2. **C1** (`wayfinder:grilling`): Capa de caché app-wide (estilo Redis) — decisión cross-cutting, no específica del módulo de reportes. Sin bloqueos.

## 9. Out of scope (decidido en este grill)

- Acciones desde el reporte (cerrar caja, anular ticket, recargar): el reporte es **solo lectura**.
- Notificaciones automáticas (alerta si varianza > umbral): ticket aparte, ligado a "Reporte de errores al admin" en el fog del mapa.
- Export a PDF: v2 si surge.
- Reportes programados (envío por email cada lunes): v2.
- Tortas como chart: excluidas por diseño (mienten con >5 categorías).
- Realtime sobre `bets`: descartado por volumen.

## 10. Resolution checklist

- [x] Q1 — lista de vistas (5 vistas, breakdown operativo + financiero).
- [x] Q2 — filtros común + específicos, query string.
- [x] Q3 — formato per-view (header, gráfico, tabla, drill-down, export).
- [x] Q4 — realtime solo en Cajas, polling 30s en el resto, on-demand en Financiero.
- [x] Q5 — histórico completo (views a crear), `daily_game_stats` extendida, 7 índices (en T1), sin caché en v1, paginación clásica 50/pág.
- [x] Q6 — KPI cards, shadcn Table, Recharts línea+barra, CSV, Sheet lateral, VES.

## Referencias cruzadas

- [T1: Migración SQL — agencias, taquilleros, shifts, audit_log](#205) — incluye los 7 índices y la extensión de `daily_game_stats` (a confirmar con el dueño de T1 si se agrega o se extrae a T7).
- [R1: Estado actual del schema Supabase remoto](#198) — fuente de verdad para nombres de tablas y columnas; documenta `all_game_rounds` como patrón para `all_bets`.
- [T5: Refactor Tickets — paginación clásica](#209) — precedente de la decisión "shadcn Table sin virtualización".
- [G2: Flujo paso a paso del POS del taquillero](#201) — fuente de `variance_review_pending` y `cash_tolerance` para el KPI "Varianzas pendientes".
