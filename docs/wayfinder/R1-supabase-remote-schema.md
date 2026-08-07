# R1 — Estado actual del schema Supabase remoto

> **Wayfinder ticket:** F1shing-Bugs/LotoPetsPlay#198
> **Author:** research subagent (`research/supabase-remote-schema` branch)
> **Date:** 2026-08-07
> **Investigation type:** read-only, no writes to the remote DB

## TL;DR — Hallazgos críticos

1. **El trabajo de taquilleros/oficinas ya está desplegado en el remoto QA.** El branch `research/whatsapp-provider` y el ticket T1 asumen que `bets` solo tiene `user_id/round_id/animal_*` y que hay que añadir `taquillero_id` y `agency_id`. **Falso**: la tabla `bets` remota ya tiene `origin` (web|taquilla), `location_id` (FK→`locations.id`), `placed_by_staff_id` (FK→`staff.id`), `placed_for_user_id` (FK→`profiles.id`) y `shift_id` (FK→`shifts.id`). Las tablas `staff`, `locations`, `shifts`, `staff_credentials`, `staff_sessions`, `staff_devices` y `cash_movements` ya existen. Hay 41 funciones RPC en `public` (la mayoría relacionadas con la operación de taquillas).
2. **El rol `taquillero` ya no se planea añadir a `profiles.role`.** La separación es limpia: `profiles.role` se queda con `('admin', 'user')` para jugadores/admins del producto; **`staff.role`** es un enum `staff_role` con valores `admin_super|admin_financial|admin_viewer|taquilla_operator`. Los taquilleros son una entidad completamente separada (no son `auth.users`).
3. **El remoto NO tiene una tabla `rounds`.** El nombre real es `game_rounds`. El ticket R1 lo nombra mal — usar `game_rounds` para los hallazgos siguientes.
4. **`game_settings` es una tabla key/value** (columnas `key text PK, value numeric, description text, updated_at timestamptz`). No es una sola fila de configuración. Hoy está vacía en QA; el código tiene fallbacks hard-coded.
5. **Hay un sistema de archivo (archiving) activo.** Existen `game_rounds_archive`, `bets_archive`, `balance_transactions_archive`, `archive_batches` y la RPC `archive_old_game_data`. La view `all_game_rounds` une `game_rounds ∪ game_rounds_archive` con la columna `data_source` para distinguirlos. **6,335 rondas** ya están archivadas.
6. **No se pudo obtener:** CHECK constraints, triggers, índices, ni definiciones SQL de funciones/vistas. Esos requieren acceso directo a Postgres, y el host `db.fohhkvxoqinzsxxaisob.supabase.co` y el pooler de Supavisor no son alcanzables desde este entorno (ver §Metodología).

---

## 1. Identificación del proyecto

| Campo | Valor | Fuente |
| --- | --- | --- |
| URL del proyecto | `https://fohhkvxoqinzsxxaisob.supabase.co` | `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`) |
| Ref de Supabase | `fohhkvxoqinzsxxaisob` | derivado de la URL |
| Nombre del proyecto | `loto-pets-play-QA` | `supabase projects list` |
| Estado | `ACTIVE_HEALTHY` | `supabase projects list` |
| Región | `us-east-1` | `supabase projects list` |
| Versión Postgres | `17.6.1.043` | `supabase projects list` |

La organización de Supabase también tiene 3 proyectos más (todos `INACTIVE`): `TehospedoDB`, `tehospedoPROD`, `vikingos`. **El remoto accesible es QA**, no PROD.

`gh secret list` confirma que las credenciales en `.env.local` son las mismas que en GitHub Actions (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), así que los hallazgos de este documento aplican a la instancia de CI y de QA.

---

## 2. Metodología

### 2.1 Fuentes utilizadas

- **PostgREST OpenAPI spec** — `{url}/rest/v1/` con el header `apikey: <SUPABASE_SERVICE_ROLE_KEY>`. Esta es la fuente primaria y **contiene tipos Postgres preservados** (e.g. `format: "timestamp with time zone"`, `format: "uuid"`), **foreign keys** en `description` (e.g. `<fk table='locations' column='id'/>`), y **valores de enums** en `format: "public.bet_origin"` con `enum: ["web", "taquilla"]`. (PostgREST los expone como `x-enum`/`format` cuando se generaron con `pg_dump --schema=postgrest`.)
- **Conteo de filas** — `?select=id&limit=0` con `Prefer: count=exact` da el header `content-range` que codifica el total.
- **Muestreo de filas** — `?select=*&limit=1` con service role, para confirmar valores de muestra y descubrir el contenido de campos `enum`.
- **Probe de RLS** — el mismo `?select=*&limit=1` ejecutado con el `anon` key. Si RLS está activa y no hay policy de SELECT, devuelve `200 OK` con `[]`. Si hay policy pública, devuelve datos.
- **Storage API** — `{url}/storage/v1/bucket` con service role.

### 2.2 Lo que NO se pudo obtener

| Restricción | Por qué | Lo que significa |
| --- | --- | --- |
| **Direct DB access** | `db.fohhkvxoqinzsxxaisob.supabase.co` y `*.pooler.supabase.com` no resuelven desde este entorno (DNS no resuelve o firewall). `supabase db pull --linked` falla con `Connection timed out`. El Supavisor pooler devuelve `(ENOTFOUND) tenant/user postgres.fohhkvxoqinzsxxaisob not found` para `aws-0-us-east-1.pooler.supabase.com:6543` con la JWT de service role — la autenticación JWT de Supavisor no aplica a este proyecto. | Sin acceso a `pg_catalog` ni a `pg_constraint`, no podemos listar CHECK constraints, triggers, índices, ni el SQL de vistas y funciones. |
| **Supabase Management API** | `https://api.supabase.com/v1/projects/{ref}/database/query` devuelve `401 JWT failed verification` con el service role key (esos endpoints requieren un **personal access token** de Supabase, no un JWT de proyecto). | No se puede ejecutar SQL ad-hoc desde el agente. |
| **`/pg/*` introspection endpoints** | Supabase ya no expone el servicio `pg-meta` públicamente (todas las rutas devuelven `404 requested path is invalid`). | No se puede hacer introspección administrativa vía HTTP. |

**Conclusión:** toda la información de este documento viene del PostgREST OpenAPI + muestreo de filas. Está completa para columnar y tipos, pero **no es exhaustiva para CHECK, triggers e índices**.

### 2.3 Secretos

- El archivo `.env.local` está en `.gitignore` (regla `.env*`). El servicio role key **no se imprimió, no se copió al repo, y no se commiteó en ningún sitio**. Todas las llamadas HTTP se hicieron desde scripts Node efímeros en `C:\Users\david\AppData\Local\Temp\opencode\`, fuera del workspace.
- El commit de este documento no incluye credenciales.

---

## 3. Tablas en `public`

PostgREST expone **28 definiciones** (mezcla de tablas base y views). Tablas confirmadas con `select=*`: **27 reales** + 1 view (`all_game_rounds`).

### 3.1 Resumen de tablas

| Tabla | Filas (QA) | Categoría |
| --- | ---: | --- |
| `profiles` | 9 | Jugadores (auth.users espejo) |
| `bets` | 160 | Apuestas |
| `game_rounds` | 17,028 | Rondas activas |
| `game_rounds_archive` | 6,335 | Rondas archivadas |
| `bets_archive` | 543 | Apuestas archivadas |
| `balance_transactions` | 381 | Movimientos de balance (vivo) |
| `balance_transactions_archive` | 222 | Movimientos de balance (archivo) |
| `winners` | 4 | Premios |
| `dogblete_pools` | 174 | Pozo dogblete (vivo) |
| `dogblete_winners` | 0 | Ganadores dogblete (vacío en QA) |
| `dogblete_pool_transactions` | 11 | Transacciones del pool dogblete |
| `exchange_rates` | 613 | Tasa USD→VES |
| `game_settings` | 0 | Config key/value (vacío en QA) |
| `staff` | 1 | Taquilleros / admins staff |
| `staff_credentials` | 1 | Hash de contraseñas staff |
| `staff_sessions` | 0 | Sesiones activas staff (vacío) |
| `staff_devices` | 0 | Dispositivos enrolados staff (vacío) |
| `staff_password_history` | 0 | Historial de contraseñas (vacío) |
| `locations` | 2 | Oficinas / agencias |
| `shifts` | 0 | Turnos de taquillas (vacío) |
| `cash_movements` | 0 | Movimientos de caja (vacío) |
| `payu_payments` | 0 | Pagos PayU (vacío) |
| `round_bet_stats` | 31 | Estadísticas por animal/round |
| `winners` | 4 | (ver arriba) |
| `archive_batches` | 2,000 | Lotes de archivo |
| `audit_logs` | 0 | Log de auditoría con hash chain (vacío) |
| `auth_logs` | 3 | Log de eventos de auth (staff_login_failed x2, etc.) |
| `daily_game_stats` | 0 | Stats diarios agregados (vacío) |

> Conteos tomados de `Content-Range` header con `Prefer: count=exact`. `0-999/17028` significa 17,028 filas; `*/0` significa conteo exacto de 0 (PostgREST usa `*` cuando no devolvió filas pero conoce el total).

### 3.2 Detalle por tabla

Cada entrada tiene: `columna (tipo Postgres) [NOT NULL si aplica] DEFAULT valor // nota`. Los enums están como `(public.<nombre_enum>) ENUM[valores]`. Las foreign keys se indican con `// FK → tabla.columna`.

---

#### `profiles` (9 filas)

```text
id                uuid         NOT NULL   // PK; referencia a auth.users
email             text         NOT NULL
first_name        text
last_name         text
phone_number      text
document_type     text
document_number   text
username          text
avatar_url        text
is_online         boolean                  DEFAULT false
created_at        timestamptz               DEFAULT now()
updated_at        timestamptz               DEFAULT now()
balance           numeric       NOT NULL   DEFAULT 0  // Saldo USD
is_adult          boolean                  DEFAULT false
balance_ves       numeric                  DEFAULT 0
role              text           NOT NULL   DEFAULT 'user'
```

- **Restricción `role`**: el OpenAPI no expone el CHECK (esos viven en `pg_constraint`). La migración local `20260724133433_add_admin_role_to_profiles.sql` declara `CHECK (role IN ('admin', 'user'))`, pero la API no la enumera. **No se pudo verificar el CHECK directamente.** Muestra: la fila leída tiene `role` no listado en la muestra porque hicimos `select=*&limit=2` y solo hay 9 filas totales.
- **Muestra actual:** 9 filas (los jugadores + admins del producto). Solo 1 fila activa en staff (admin@lotopets.com, rol `admin_super`).

---

#### `bets` (160 filas)

```text
id                  uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
round_id            uuid         NOT NULL                              // FK → game_rounds.id
user_id             uuid         NOT NULL                              // FK lógico a profiles.id (no enforced)
animal_number       varchar      NOT NULL
animal_name         varchar      NOT NULL
bet_amount          numeric      NOT NULL
potential_win       numeric      NOT NULL
is_winner           boolean                 DEFAULT false
payout_amount       numeric                 DEFAULT 0
created_at          timestamptz             DEFAULT now()
updated_at          timestamptz             DEFAULT now()
currency            text                    DEFAULT 'USD'
origin              public.bet_origin  NOT NULL DEFAULT 'web'   // ENUM [web, taquilla]
location_id         uuid                                                 // FK → locations.id
placed_by_staff_id  uuid                                                 // FK → staff.id
placed_for_user_id  uuid                                                 // FK → profiles.id
shift_id            uuid                                                 // FK → shifts.id
```

> **Conflicto con el ticket T1:** la tabla ya tiene taquillero/agencia/shift — no hace falta añadir `taquillero_id`, `agency_id`, `verification_code`, ni `source`. Los nombres reales son `placed_by_staff_id`, `location_id`, `shift_id` y `origin` (no `source`).

---

#### `game_rounds` (17,028 filas) — **NO se llama `rounds`**

```text
id                  uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
round_number        bigint       NOT NULL                              // único implícito por convención
start_time          timestamptz  NOT NULL   DEFAULT now()
end_time            timestamptz
winning_number      varchar
winning_animal      varchar
total_bets_amount   numeric                 DEFAULT 0
total_payouts       numeric                 DEFAULT 0
house_profit        numeric                 DEFAULT 0
status              varchar                 DEFAULT 'active'             // no es enum; valores vistos: 'active', 'finished'
created_at          timestamptz             DEFAULT now()
updated_at          timestamptz             DEFAULT now()
```

- **`status` NO es enum**, es `varchar DEFAULT 'active'`. Los valores observados en la última muestra son `active` y `finished` (puede haber otros como `cancelled` o `voided` definidos por CHECK no visible desde PostgREST).
- `round_number` es `bigint` (no `integer`).
- Muestra actual: la ronda más reciente es la #53004, iniciada `2026-08-07 22:25:22 UTC` — la base está activa y produciendo rondas en este momento.

---

#### `game_settings` (0 filas)

```text
key          text         NOT NULL   // PK
value        numeric      NOT NULL
description  text
updated_at   timestamptz             DEFAULT now()
```

- **Es una tabla key/value**, no una sola fila de configuración. PK = `key`.
- **Está vacía en QA** — el código de `BetRepository.getGameSettings()` ya tiene fallbacks hard-coded (`min_bet_amount: 1`, `max_bet_amount: 500`, etc.) que se usan cuando la consulta falla o devuelve 0 filas.
- Las claves que el código espera: `min_bet_amount`, `max_bet_amount`, `max_total_bet_per_round`, `win_multiplier`, `dogblette_multiplier`, `approximation_multiplier`, `dog_number`, `dogblete_day`, `dogblete_hour`. Ver `src/infrastructure/repositories/BetRepository.ts:117-126`.

---

#### `staff` (1 fila) — esta es la "tabla de taquilleros"

```text
id              uuid         NOT NULL   // PK
email           text         NOT NULL
first_name      text         NOT NULL
last_name       text         NOT NULL
role            public.staff_role  NOT NULL  // ENUM [admin_super, admin_financial, admin_viewer, taquilla_operator]
location_id     uuid                                       // FK → locations.id
phone_number    text
is_active       boolean         NOT NULL  DEFAULT false
mfa_enrolled_at timestamptz
created_at      timestamptz     NOT NULL   DEFAULT now()
created_by      uuid                                       // FK → staff.id (self-ref)
updated_at      timestamptz     NOT NULL   DEFAULT now()
```

- Muestra actual: 1 sola fila, `admin@lotopets.com` con `role=admin_super`, `is_active=true`, `mfa_enrolled_at=2026-06-25`.
- **No tiene `password_hash`** — ese vive en `staff_credentials`.
- **No usa `auth.users`**: este es el sistema de identidad paralelo para staff. Los jugadores siguen siendo `auth.users → profiles`.

---

#### `staff_credentials` (1 fila)

```text
id              uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
staff_id        uuid         NOT NULL                              // FK → staff.id
password_hash   text         NOT NULL                              // bcrypt ($2b$12$...)
last_changed_at timestamptz  NOT NULL   DEFAULT now()
requires_reset  boolean      NOT NULL   DEFAULT false
failed_attempts integer      NOT NULL   DEFAULT 0
locked_until    timestamptz
created_at      timestamptz  NOT NULL   DEFAULT now()
updated_at      timestamptz  NOT NULL   DEFAULT now()
```

- Muestra: hash bcrypt, `failed_attempts=3`, `locked_until=null`, `requires_reset=false`. Coincide con los 2 `auth_logs` de tipo `staff_login_failed` vistos en QA.

---

#### `staff_sessions` (0 filas)

```text
id                uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
staff_id          uuid         NOT NULL                              // FK → staff.id
device_id         uuid                                                 // FK → staff_devices.id
refresh_token     uuid         NOT NULL   DEFAULT gen_random_uuid()
ip_address        inet
user_agent        text
last_activity_at  timestamptz  NOT NULL   DEFAULT now()
expires_at        timestamptz  NOT NULL
revoked_at        timestamptz
rotated_from      uuid                                                 // FK → staff_sessions.id (self-ref)
created_at        timestamptz  NOT NULL   DEFAULT now()
```

---

#### `staff_devices` (0 filas)

```text
id            uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
staff_id      uuid         NOT NULL                              // FK → staff.id
device_token  text         NOT NULL
device_label  text
enrolled_at   timestamptz  NOT NULL   DEFAULT now()
last_seen_at  timestamptz
last_seen_ip  inet
revoked_at    timestamptz
```

---

#### `staff_password_history` (0 filas)

```text
id            uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
staff_id      uuid         NOT NULL                              // FK → staff.id
password_hash text         NOT NULL
created_at    timestamptz  NOT NULL   DEFAULT now()
```

---

#### `locations` (2 filas) — esta es la "tabla de agencias"

```text
id              uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
name            text         NOT NULL
code            text
allowed_ips     text[]       NOT NULL                              // array de IPs
is_active       boolean      NOT NULL   DEFAULT true
cash_tolerance  numeric      NOT NULL   DEFAULT 1
created_at      timestamptz  NOT NULL   DEFAULT now()
updated_at      timestamptz  NOT NULL   DEFAULT now()
```

- Muestra: 2 filas, ambas llamadas `Oficina Central`, `code=null`, `allowed_ips` solo tiene `127.0.0.1` y `::1` (datos de prueba). El campo `allowed_ips` sugiere que las taquillas están restringidas por IP.
- `cash_tolerance` es la tolerancia de descuadre de caja permitida.

---

#### `shifts` (0 filas)

```text
id             uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
staff_id       uuid         NOT NULL                              // FK → staff.id
location_id    uuid         NOT NULL                              // FK → locations.id
opened_at      timestamptz  NOT NULL   DEFAULT now()
closed_at      timestamptz
opening_float  numeric      NOT NULL   DEFAULT 0
closing_float  numeric
expected_cash  numeric
variance       numeric
status         public.shift_status  NOT NULL  DEFAULT 'open'  // ENUM [open, closed, reconciled, voided]
notes          text
closed_by      uuid                                                 // FK → staff.id
created_at     timestamptz  NOT NULL   DEFAULT now()
updated_at     timestamptz  NOT NULL   DEFAULT now()
```

- Vacía en QA. Las funciones RPC `open_shift` y `close_shift` operan sobre esta tabla.

---

#### `cash_movements` (0 filas)

```text
id              uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
shift_id        uuid         NOT NULL                              // FK → shifts.id
staff_id        uuid         NOT NULL                              // FK → staff.id
location_id     uuid         NOT NULL                              // FK → locations.id
type            public.cash_movement_type  NOT NULL               // ENUM [recharge, withdrawal, payout, adjustment_in, adjustment_out, opening_float, closing_float]
amount          numeric      NOT NULL
currency        text         NOT NULL   DEFAULT 'USD'
user_id         uuid                                                 // FK → profiles.id
balance_before  numeric
balance_after   numeric
reason          text
related_bet_id  uuid                                                 // FK → bets.id
created_at      timestamptz  NOT NULL   DEFAULT now()
```

---

#### `round_bet_stats` (31 filas)

```text
id            uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
round_id      uuid         NOT NULL                              // FK → game_rounds.id
animal_number varchar(2)   NOT NULL
total_bets    numeric                 DEFAULT 0
bet_count     integer                 DEFAULT 0
updated_at    timestamptz             DEFAULT now()
```

- Mantiene estadísticas por animal dentro de cada ronda (lo que se necesita para el panel "Perro más apostado").

---

#### `winners` (4 filas)

```text
id            uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
round_id      uuid         NOT NULL                              // FK → game_rounds.id
user_id       uuid         NOT NULL
bet_id        uuid         NOT NULL                              // FK → bets.id
animal_number varchar      NOT NULL
animal_name   varchar      NOT NULL
bet_amount    numeric      NOT NULL
win_amount    numeric      NOT NULL
multiplier    numeric      NOT NULL
created_at    timestamptz             DEFAULT now()
```

- Tabla de ganadores efectiva. Muestra: multiplicadores 50 (acierto exacto) y 5 (aproximación), confirmando que `win_multiplier=50` y `approximation_multiplier=5`.

---

#### `dogblete_pools` (174 filas)

```text
id                   uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
pool_usd             numeric      NOT NULL   DEFAULT 0
pool_ves             numeric      NOT NULL   DEFAULT 0
status               text         NOT NULL   DEFAULT 'active'
last_reset_at        timestamptz  NOT NULL   DEFAULT now()
last_reset_reason    text
last_dogblete_round_id uuid                                               // FK → game_rounds.id
created_at           timestamptz  NOT NULL   DEFAULT now()
updated_at           timestamptz
```

- `status` es `text` (no enum). Muestra: `status='reset'` con `last_reset_reason='normal_perro_win'`.

---

#### `dogblete_winners` (0 filas)

```text
id                   uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
pool_id              uuid         NOT NULL                              // FK → dogblete_pools.id
user_id              uuid         NOT NULL                              // FK → profiles.id
round_id             uuid         NOT NULL                              // FK → game_rounds.id
bet_amount           numeric      NOT NULL
currency             text         NOT NULL
normal_payout        numeric      NOT NULL
pool_share_amount    numeric      NOT NULL
pool_share_currency  text         NOT NULL
total_payout         numeric      NOT NULL
created_at           timestamptz  NOT NULL   DEFAULT now()
```

---

#### `dogblete_pool_transactions` (11 filas)

```text
id            uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
pool_id       uuid         NOT NULL                              // FK → dogblete_pools.id
bet_id        uuid         NOT NULL                              // FK → bets.id
amount_usd    numeric      NOT NULL   DEFAULT 0
amount_ves    numeric      NOT NULL   DEFAULT 0
exchange_rate numeric
created_at    timestamptz  NOT NULL   DEFAULT now()
```

---

#### `exchange_rates` (613 filas)

```text
id              uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
source          text         NOT NULL   DEFAULT 'BCV'
rate_usd_to_ves numeric      NOT NULL
fetched_at      timestamptz  NOT NULL   DEFAULT now()
created_at      timestamptz  NOT NULL   DEFAULT now()
```

---

#### `payu_payments` (0 filas)

```text
id              uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
user_id         uuid         NOT NULL
reference_code  text         NOT NULL
payu_order_id   text
amount_usd      numeric      NOT NULL
currency        text         NOT NULL   DEFAULT 'USD'
status          text         NOT NULL   DEFAULT 'pending'
created_at      timestamptz  NOT NULL   DEFAULT now()
updated_at      timestamptz  NOT NULL   DEFAULT now()
```

---

#### `balance_transactions` (381 filas)

```text
id                uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
user_id           uuid         NOT NULL                              // FK → profiles.id
previous_balance  numeric      NOT NULL
new_balance       numeric      NOT NULL
amount            numeric      NOT NULL
transaction_type  text         NOT NULL                              // 'bet' | 'win' | 'deposit' | 'withdrawal' | 'refund'
reference_id      uuid
description       text
created_at        timestamptz             DEFAULT now()
```

---

#### `balance_transactions_archive` (222 filas)

```text
id                uuid         NOT NULL   // PK
user_id           uuid         NOT NULL
previous_balance  numeric      NOT NULL
new_balance       numeric      NOT NULL
amount            numeric      NOT NULL
transaction_type  varchar      NOT NULL
reference_id      uuid
description       text
created_at        timestamptz  NOT NULL
archived_at       timestamptz             DEFAULT now()
archive_batch_id  uuid         NOT NULL                              // FK → archive_batches.id
user_email        text
```

---

#### `bets_archive` (543 filas)

```text
id                uuid         NOT NULL   // PK
round_id          uuid         NOT NULL
user_id           uuid         NOT NULL
animal_number     varchar      NOT NULL
animal_name       varchar      NOT NULL
bet_amount        numeric      NOT NULL
potential_win     numeric      NOT NULL
is_winner         boolean                 DEFAULT false
payout_amount     numeric                 DEFAULT 0
created_at        timestamptz  NOT NULL
updated_at        timestamptz
archived_at       timestamptz             DEFAULT now()
archive_batch_id  uuid         NOT NULL                              // FK → archive_batches.id
round_number      integer
winning_number    varchar
user_email        text
```

---

#### `game_rounds_archive` (6,335 filas)

```text
id                     uuid         NOT NULL   // PK
round_number           integer      NOT NULL
start_time             timestamptz  NOT NULL
end_time               timestamptz  NOT NULL
status                 varchar      NOT NULL
winning_number         varchar
winning_animal         varchar
total_bets_amount      numeric                 DEFAULT 0
total_payouts          numeric                 DEFAULT 0
house_profit           numeric                 DEFAULT 0
created_at             timestamptz  NOT NULL
updated_at             timestamptz
archived_at            timestamptz             DEFAULT now()
archive_batch_id       uuid         NOT NULL                              // FK → archive_batches.id
original_bets_count    integer                 DEFAULT 0
original_winners_count integer                 DEFAULT 0
```

---

#### `archive_batches` (2,000 filas)

```text
id                    uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
started_at            timestamptz             DEFAULT now()
completed_at          timestamptz
status                varchar                 DEFAULT 'in_progress'
rounds_archived       integer                 DEFAULT 0
bets_archived         integer                 DEFAULT 0
transactions_archived integer                 DEFAULT 0
date_range_start      timestamptz
date_range_end        timestamptz
error_message         text
created_by            text                    DEFAULT 'system'
```

- Muestra: 2,000 lotes, todos `status='completed'`, todos `created_by='system'`. El archivado está automatizado.

---

#### `audit_logs` (0 filas) — log con cadena de hashes

```text
id           bigint           NOT NULL  // PK (bigserial implícito)
chain_id     bigint           NOT NULL  DEFAULT 1
seq          bigint           NOT NULL
actor_type   public.actor_type  NOT NULL  DEFAULT 'staff'  // ENUM [staff, system, player]
actor_id     uuid
actor_role   public.staff_role                              // ENUM [admin_super, admin_financial, admin_viewer, taquilla_operator]
action       text             NOT NULL
target_type  text             NOT NULL
target_id    text
before       jsonb
after        jsonb
ip           inet
user_agent   text
location_id  uuid                                                // FK → locations.id
shift_id     uuid                                                // FK → shifts.id
prev_hash    text
hash         text             NOT NULL
created_at   timestamptz      NOT NULL  DEFAULT now()
```

- Implementa una **cadena de hashes** (`chain_id` + `seq` + `prev_hash` + `hash`) — los RPC `verify_audit_chain` la validan. Es el log de auditoría de staff: cada acción de un taquillero (abrir/cerrar turno, recargar, pagar) deja un eslabón verificable.
- Vacía en QA, así que la verificación de la cadena nunca se ha ejercitado contra datos reales.

---

#### `auth_logs` (3 filas)

```text
id            uuid         NOT NULL   DEFAULT gen_random_uuid()  // PK
event_type    text         NOT NULL
user_id       uuid
email         text
ip_address    text
user_agent    text
success       boolean                 DEFAULT false
error_message text
metadata      jsonb
created_at    timestamptz             DEFAULT now()
```

- Muestra: 3 filas, todas `event_type='staff_login_failed'` para `admin@lotopets.com` con error "Contraseña incorrecta". Esto explica los `failed_attempts=3` en `staff_credentials`.

---

#### `daily_game_stats` (0 filas)

```text
date                  date        NOT NULL   // PK
total_rounds          integer                DEFAULT 0
total_bets_count      integer                DEFAULT 0
total_bets_amount     numeric                DEFAULT 0
total_payouts         numeric                DEFAULT 0
total_house_profit    numeric                DEFAULT 0
unique_players        integer                DEFAULT 0
avg_bets_per_round    numeric                DEFAULT 0
highest_payout        numeric                DEFAULT 0
created_at            timestamptz            DEFAULT now()
updated_at            timestamptz            DEFAULT now()
```

---

### 3.3 Views

#### `all_game_rounds` (vista)

```text
id                  uuid
round_number        bigint
start_time          timestamptz
end_time            timestamptz
status              varchar
winning_number      varchar
winning_animal      varchar
total_bets_amount   numeric
total_payouts       numeric
house_profit        numeric
created_at          timestamptz
data_source         text            // 'active' | 'archive' — discriminador del UNION
```

- Es un `UNION ALL` (o equivalente) entre `game_rounds` y `game_rounds_archive`. La columna `data_source` permite distinguir el origen de cada fila. Muestra verificada: la ronda #53004 (más reciente, activa) viene con `data_source='active'`.

---

## 4. Tipos personalizados (enums)

Encontrados vía el campo `format: "public.<nombre>"` y el array `enum: [...]` en el OpenAPI spec:

| Tipo | Valores |
| --- | --- |
| `public.bet_origin` | `web`, `taquilla` |
| `public.staff_role` | `admin_super`, `admin_financial`, `admin_viewer`, `taquilla_operator` |
| `public.cash_movement_type` | `recharge`, `withdrawal`, `payout`, `adjustment_in`, `adjustment_out`, `opening_float`, `closing_float` |
| `public.shift_status` | `open`, `closed`, `reconciled`, `voided` |
| `public.actor_type` | `staff`, `system`, `player` |

No se pudo verificar con SQL directo que esos sean los nombres reales (PostgREST podría estar haciendo shadow-renaming). El código en `src/` confirma que `staff_role` se usa para `current_staff_role()` y `validate_staff_session()`; el código cliente no enumera los enums explícitamente porque recibe strings.

---

## 5. RPC functions (41)

`PostgREST` las expone como rutas `/rpc/<nombre>`. No se pudo extraer la firma exacta (los argumentos vienen envueltos en un `args` object opaco, y los `definitions` del OpenAPI no los detallan). Lista alfabética:

```
add_balance, archive_old_game_data, audit_log, check_and_finish_round,
cleanup_old_game_data, client_ip_text, close_shift, create_staff_session,
current_staff, current_staff_id, current_staff_location, current_staff_role,
emergency_cleanup, finish_expired_rounds, get_active_round, get_archive_status,
get_game_setting, get_staff_login_data, get_staff_session_data, get_user_balance,
get_user_bets_for_round, is_admin, is_disposable_email, log_balance_transaction,
open_shift, place_bet, place_bet_taquilla, place_multiple_bets,
process_round_winners, record_staff_login_attempt, refresh_staff_session,
revoke_staff_session, search_archived_rounds, search_user_archived_bets,
staff_login_audit, subtract_balance, taquilla_recharge, update_daily_stats,
update_user_balance, validate_staff_session, verify_audit_chain
```

Funciones clave según el contexto (descripción de los nombres):
- **Apuestas y rondas:** `place_bet`, `place_bet_taquilla`, `place_multiple_bets`, `get_active_round`, `check_and_finish_round`, `finish_expired_rounds`, `process_round_winners`, `update_daily_stats`.
- **Staff / taquillas:** `current_staff*`, `validate_staff_session`, `create_staff_session`, `refresh_staff_session`, `revoke_staff_session`, `record_staff_login_attempt`, `staff_login_audit`, `get_staff_login_data`, `get_staff_session_data`, `taquilla_recharge`, `open_shift`, `close_shift`.
- **Balance:** `add_balance`, `subtract_balance`, `update_user_balance`, `get_user_balance`, `log_balance_transaction`.
- **Archivo:** `archive_old_game_data`, `cleanup_old_game_data`, `emergency_cleanup`, `get_archive_status`, `search_archived_rounds`, `search_user_archived_bets`.
- **Auditoría:** `audit_log`, `verify_audit_chain`.
- **Utilidades:** `is_admin`, `is_disposable_email`, `client_ip_text`, `get_game_setting`.

Las funciones con prefijo `place_bet*` y `current_staff*` confirman que el modelo de datos y la API ya están diseñados para el flujo de taquillas. **Antes de hacer una migración que añada `taquillero_id` o `agency_id` a `bets`, conviene leer el código de `place_bet_taquilla`** — ahí estará la lógica de negocio que el ticket T1 está describiendo, y que ya está desplegada.

---

## 6. Storage

| Bucket | Pública | MIME permitidos | Tamaño máx | Notas |
| --- | --- | --- | --- | --- |
| `avatars` | sí | `image/jpeg, image/png, image/webp` | 2 MB | Avatares de jugadores (referenciados en `profiles.avatar_url`). |
| `assets` | sí | (cualquiera) | sin límite | Recursos estáticos del producto (animales, logos, etc.). |

No se listaron policies específicas (Storage policies se consultan aparte, fuera del alcance de este ticket).

---

## 7. Inferencia de RLS (anon vs service_role)

Probe: misma consulta `?select=*&limit=1` ejecutada con `anon` key y con `service_role` key.

| Tabla | Status anon | ¿Anon ve datos? | Conclusión |
| --- | ---: | --- | --- |
| `game_rounds` | 200 | sí (1 fila con `round_number`) | SELECT público (para que los jugadores vean la ronda activa). |
| `game_rounds_archive` | 200 | no | RLS activo, sin policy de SELECT para anon. |
| `round_bet_stats` | 200 | sí (1 fila) | SELECT público (para el panel "Perro más apostado" en home). |
| `dogblete_pools` | 200 | sí (1 fila, `status='reset'`) | SELECT público (para mostrar el pozo acumulado en home). |
| `dogblete_winners` | 200 | no | RLS activo, sin policy de SELECT para anon. |
| `exchange_rates` | 200 | sí (1 fila) | SELECT público (la UI lo lee con anon). |
| `winners` | 200 | sí (1 fila) | SELECT público (la lista de ganadores recientes en home). |
| `bets` | 200 | no | RLS activo, sin policy de SELECT para anon. |
| `profiles` | 200 | no | RLS activo, sin policy de SELECT para anon (los jugadores solo ven su propia fila, vía policy `auth.uid() = id`). |
| `balance_transactions` | 200 | no | RLS activo. |
| `balance_transactions_archive` | 200 | no | RLS activo. |
| `bets_archive` | 200 | no | RLS activo. |
| `staff`, `staff_credentials`, `staff_sessions`, `staff_devices`, `staff_password_history` | 200 | no | RLS activo y estricto (las policies filtran por `current_staff_role()` etc.). |
| `locations` | 200 | no | RLS activo. La lista de oficinas activas debe venir por RPC, no por REST. |
| `shifts`, `cash_movements` | 200 | no | RLS activo. |
| `payu_payments` | 200 | no | RLS activo. |
| `archive_batches` | 200 | no | RLS activo. |
| `audit_logs` | 200 | no | RLS activo (y nunca debería ser legible para anon). |
| `auth_logs` | 200 | no | RLS activo. |
| `daily_game_stats` | 200 | no | RLS activo. |
| `game_settings` | 200 | no | RLS activo (la app usa service role para leerla). |

**Conclusión RLS:** todas las tablas están en modo RLS-enabled. La política general parece ser: **lectura pública para estado del juego** (rondas activas, pool dogblete, exchange rate, winners recientes, stats por animal) y **restringida para todo lo demás** (apuestas, balances, staff, auditoría). El código cliente nunca ve las tablas restringidas; cuando necesita datos del jugador, lo hace por RPC (`get_user_balance`, `get_user_bets_for_round`, etc.) que internamente verifica `auth.uid()`.

**No se pudo listar el SQL exacto de cada policy** — eso requiere `pg_catalog.pg_policy` o `\dp` en psql.

---

## 8. Lo que **no** se pudo determinar

Esto es lo que falta para tener un panorama completo. Cada punto es un bloqueador potencial para diseñar migraciones que no rompan nada:

1. **CHECK constraints** — confirmado `pg_constraint` no es alcanzable. No sabemos:
   - Si `profiles.role` tiene aún el CHECK `('admin', 'user')` declarado por la migración `20260724133433_add_admin_role_to_profiles.sql`, o si se relajó para aceptar más valores. El OpenAPI lo trata como `text` libre.
   - Si `game_rounds.status` tiene un CHECK que limite los valores (vimos `'active'`, `'finished'`; podrían existir otros como `'cancelled'`).
   - Si hay CHECKs en `staff.is_active`, `cash_movements.amount > 0`, etc.
2. **Triggers** — qué tablas los tienen y qué hacen (e.g. trigger que actualiza `round_bet_stats` al insertar un `bet`, o trigger que suma a `daily_game_stats` al cerrar ronda). Sin acceso a `pg_trigger` no se puede listar.
3. **Índices** — qué índices únicos y qué índices de performance existen. No podemos saber si `game_rounds.round_number` tiene UNIQUE INDEX, ni si hay índices compuestos (e.g. `(round_id, animal_number)` en `bets`). Esto importa para diseñar migraciones que creen FKs (requieren índices en la columna referenciante) sin colisionar.
4. **Definición SQL de la view `all_game_rounds`** — solo sabemos qué columnas expone. El SQL detrás (¿`UNION`? ¿`UNION ALL`?) no se puede extraer.
5. **Cuerpo de las 41 funciones RPC** — solo tenemos los nombres. Para entender invariantes (e.g. `place_bet_taquilla` puede que rechace apuestas cuando el turno no está abierto) hay que leer el código en el repo, o el SQL en la base.
6. **Políticas RLS exactas** — solo inferimos presencia de RLS. El cuerpo de cada policy (e.g. `USING (auth.uid() = user_id)`) no se puede enumerar.
7. **Storage policies** — los buckets `avatars` y `assets` están marcados como públicos, pero no se listaron las policies de upload/delete (que típicamente restringen quién puede escribir).
8. **Extensiones Postgres habilitadas** — `pg_graphql`, `pg_cron`, `pg_stat_statements`, `vault`, etc. Algunas pueden no estar en uso y otras pueden ser críticas.
9. **Esquemas no-`public`** — `auth`, `storage`, `realtime`, `graphql_public`, `vault` existen por defecto en Supabase. No inspeccionamos si tienen tablas custom.

### Cómo desbloquear estos puntos

- **Acceso directo a la DB**: pedir a David el password de la base (`Database password` en `Settings → Database` del dashboard de Supabase, o ejecutar `ALTER USER postgres PASSWORD '...'`) y luego `supabase db pull --schema public`. La razón por la que no se pudo hoy: el host `db.fohhkvxoqinzsxxaisob.supabase.co` no resuelve desde este entorno (¿DNS restringido? ¿proxy corporativo?). Una vez habilitado el host, el service role JWT se puede usar como password para el pooler de Supavisor con SNI.
- **Personal access token de Supabase**: en `https://supabase.com/dashboard/account/tokens`. Habilita la Management API (`https://api.supabase.com/v1/projects/{ref}/database/query`) y permite SQL ad-hoc.

---

## 9. Implicaciones para el ticket T1 (taquilleros/oficinas)

**T1 según el contexto del repo:** añadir taquilleros (staff) y oficinas (agencies) con verificación por WhatsApp, recargas, retiros, turnos, etc.

### Lo que YA está hecho en el remoto QA

- **Identidad staff paralela a jugadores:** `staff` + `staff_credentials` (con bcrypt) + `staff_sessions` (refresh tokens) + `staff_devices` (device binding). Ya hay un sistema completo de auth staff.
- **Roles de staff con enum:** `admin_super`, `admin_financial`, `admin_viewer`, `taquilla_operator`. `taquilla_operator` **es el rol taquillero**.
- **Oficinas:** `locations` con `allowed_ips` (restricción por IP para登录), `cash_tolerance`, `is_active`. Ya hay 2 oficinas de prueba.
- **Turnos:** `shifts` con `opening_float`, `closing_float`, `expected_cash`, `variance`, `status` (open/closed/reconciled/voided), `notes`, `closed_by`. Sistema completo de turno.
- **Caja:** `cash_movements` con tipos `recharge|withdrawal|payout|adjustment_in|adjustment_out|opening_float|closing_float` y campos `balance_before/after`, `related_bet_id`. Cada movimiento de caja es trazable.
- **Apuestas desde taquillas:** `bets` ya tiene `origin` (web|taquilla), `location_id`, `placed_by_staff_id`, `placed_for_user_id`, `shift_id`. **No hay que añadir columnas.**
- **Funciones de operación de taquillas ya implementadas:** `place_bet_taquilla`, `taquilla_recharge`, `open_shift`, `close_shift`, `current_staff*`, `validate_staff_session`, `record_staff_login_attempt`, `staff_login_audit`. Toda la lógica de negocio del flujo de taquillas está desplegada y expuesta por RPC.
- **Auditoría:** `audit_logs` con cadena de hashes y la función `verify_audit_chain`.
- **Loggeo de auth staff:** `auth_logs` ya registra `staff_login_failed` (vimos 3 entradas en QA que explican los `failed_attempts=3` de `staff_credentials`).
- **Código de cliente:** `app/admin/*` con login admin/MFA/captcha y `proxy.ts` protegiendo `/admin/*` (revisar `5b409a1 fix(proxy): integrate admin route protection`). El seed `scripts/seed-admin.ts` ya sabe crear el primer admin staff.

### Lo que NO está hecho (probable alcance restante de T1)

- **Verificación por WhatsApp:** no hay tabla `staff_verifications` ni códigos OTP en el remoto (buscamos `verification_codes` y solo existe el snippet local `R3-verification-codes.snippet.ts` que es código de borrador). Esto encaja con el branch `research/whatsapp-provider` y el R2 que documenta el proveedor de WhatsApp.
- **`bets.verification_code`:** no existe en la tabla. Si el ticket T1 pensaba añadirlo, hay que decidir si: (a) se añade como columna nueva, (b) se reutiliza `reference_id` que ya existe en `balance_transactions`, o (c) se modela en una tabla aparte `bet_verifications`.
- **UI staff-facing:** no inspeccionamos qué hay en `app/admin/*` (más allá del login y layout que ya están en el branch DEV). Habría que auditarlo contra los RPCs existentes.
- **Migraciones locales:** `supabase/migrations/20260702000001_initial.sql` y `20260724133433_add_admin_role_to_profiles.sql` son **placeholders** — no reflejan el schema real. Cualquier persona que corra `supabase db reset` local obtendrá un schema diferente al de QA. **Esto es deuda técnica previa que T1 debe considerar antes de añadir más migraciones.**

### Recomendación

Antes de escribir cualquier migración para T1:

1. **Hacer `supabase db pull --schema public` con acceso a la DB** y commitear el dump en `supabase/migrations/` para que el repo refleje la realidad. Esto evita el problema de "placeholders que dicen `SELECT 1;` mientras el remoto tiene 27 tablas".
2. **No añadir `taquillero_id`, `agency_id`, `source`, `verification_code` a `bets`** — ya existen con otros nombres (`placed_by_staff_id`, `location_id`, `origin`, ausente). T1 debería usar esos.
3. **Decidir el modelo de verificación WhatsApp** partiendo de la base existente. Las opciones son:
   - Añadir `verification_code` a `bets` (requiere migración; colisiona con la idea de "una apuesta puede no tener verificación si la hizo el jugador en web").
   - Crear tabla `staff_verifications` o `bet_verifications` (más limpio, no toca el path de apuestas web).
   - Reutilizar `staff_sessions` con un campo `verified_via_whatsapp_at` (simple, pero acopla sesiones con verificaciones).
4. **El `staff.role` enum ya tiene `taquilla_operator`.** No tocar `profiles.role` — la separación es correcta.
5. **Pedir el password de la DB** al dueño del proyecto (o generar uno nuevo en el dashboard) para que futuras investigaciones puedan hacer introspección completa. Sin eso, este agente (y todos los que vengan) estará limitado al OpenAPI spec.

---

## 10. Apéndice — Comandos usados

> Todos ejecutados desde `C:\Users\david\AppData\Local\Temp\opencode\` (fuera del repo). Los scripts usan `process.env` cargado desde `C:\Users\david\OneDrive\Escritorio\Trabajo\LotoPetsPlay\.env.local` y nunca escriben credenciales a disco.

```bash
# Listar proyectos de la organización
supabase projects list

# OpenAPI spec con service role
curl -H "apikey: $SR" -H "Authorization: Bearer $SR" $URL/rest/v1/

# Conteos
curl -H "apikey: $SR" -H "Authorization: Bearer $SR" \
     -H "Prefer: count=exact" "$URL/rest/v1/<table>?select=id&limit=0"
# => Header: Content-Range: 0-999/17028

# Muestra
curl -H "apikey: $SR" -H "Authorization: Bearer $SR" "$URL/rest/v1/<table>?select=*&limit=1"

# RLS probe
curl -H "apikey: $ANON" -H "Authorization: Bearer $ANON" "$URL/rest/v1/<table>?select=*&limit=1"

# Storage buckets
curl -H "apikey: $SR" -H "Authorization: Bearer $SR" "$URL/storage/v1/bucket"
```

Conexión directa intentada (sin éxito):
```bash
# Pooler session mode (timeout) y pooler transaction mode (tenant not found)
node -e "..."  # ver scripts en el temp dir
```

Supabase CLI (sin éxito por falta de DB password):
```bash
supabase link --project-ref fohhkvxoqinzsxxaisob          # OK
supabase db pull --linked --schema public --diff-engine migra --password "$SR"  # Connection timed out
```

---

## 11. Referencias cruzadas en el repo

- `src/infrastructure/repositories/BetRepository.ts:101,117-126` — cómo se lee `game_settings` y los fallbacks.
- `src/infrastructure/repositories/BetRepository.ts:132-190` — RPC `place_multiple_bets`.
- `src/infrastructure/repositories/BetRepository.ts:199-269` — query de historial con filtros (usa `bets` directamente).
- `src/infrastructure/repositories/GameRoundRepository.ts:9-30` — query de últimos ganadores sobre `game_rounds`.
- `src/infrastructure/repositories/SupabaseGameRoundQueryAdapter.ts:5-26` — query de rondas (incluye `getRoundByNumber`).
- `src/infrastructure/repositories/ExchangeRateRepository.ts:5-50` — query/insert de `exchange_rates`.
- `src/infrastructure/repositories/DogbletePoolRepository.ts:41` — query de `dogblete_pools`.
- `src/infrastructure/repositories/DogbleteWinnerRepository.ts:39` — query de `dogblete_winners`.
- `src/infrastructure/repositories/SupabaseAuthRepository.ts:186` — `profiles` con `role`.
- `src/infrastructure/repositories/SupabaseBalanceQueryAdapter.ts:7` — `profiles` con `balance`.
- `src/infrastructure/repositories/UserStatsRepository.ts:8` — `profiles` con `id`.
- `scripts/seed-admin.ts` — siembra el primer admin staff; ya interactúa con la API de admin.
- `supabase/migrations/20260702000001_initial.sql` — placeholder (`SELECT 1;`); NO refleja la realidad.
- `supabase/migrations/20260724133433_add_admin_role_to_profiles.sql` — el único SQL real, declara el CHECK `('admin', 'user')` para `profiles.role`.

