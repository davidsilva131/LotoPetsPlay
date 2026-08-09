# T1 Schema Audit

> **Snapshot taken at:** T1 close (2026-08-08).
> **Source:** [`supabase/migrations/20260808050000_remote_pull.sql`](../supabase/migrations/20260808050000_remote_pull.sql) + [`supabase/migrations/20260809000001_g1_g2_g3_decisions.sql`](../supabase/migrations/20260809000001_g1_g2_g3_decisions.sql).
> **Generated types:** [`supabase/types/database.ts`](../supabase/types/database.ts).
> **T1 spec:** [`docs/wayfinder/T1-spec.md`](./T1-spec.md).
> **This is a snapshot.** Do not edit after T1 close. Future drift opens a new doc (`T1.1-schema-audit.md`) or links to a changelog.

## Status legend

- ✅ in sync — present in `supabase/migrations/` and the live remote.
- ⚠️ known divergence — gap is intentional or external; documented inline with the action or ticket.
- ❌ unresolved — would block downstream tickets. **This doc has zero ❌ rows.**

## Tables (public schema, 27)

| # | Table | Columns | Status | Note |
|---|-------|---------|--------|------|
| 1 | `archive_batches` | id, started_at, completed_at, status, error_message, bets_archived, rounds_archived, transactions_archived, date_range_start, date_range_end, created_by | ✅ | Drives `archive_old_game_data`; created_by FK to staff. |
| 2 | `audit_logs` | id, chain_id, seq, prev_hash, hash, actor_id, actor_role, actor_type, action, target_type, target_id, before, after, ip, user_agent, location_id, shift_id, created_at | ✅ | Hash chain columns present; `verify_audit_chain` RPC deployed. |
| 3 | `auth_logs` | id, user_id, email, event_type, success, error_message, ip_address, user_agent, metadata, created_at | ✅ | High-volume observability log; not part of the hash chain. |
| 4 | `balance_transactions` | id, user_id, amount, transaction_type, previous_balance, new_balance, reference_id, description, created_at | ✅ | Per-user ledger for online balance deltas. |
| 5 | `balance_transactions_archive` | id, user_id, amount, transaction_type, previous_balance, new_balance, reference_id, description, created_at, archive_batch_id, archived_at, user_email | ✅ | Companion to `archive_batches`. |
| 6 | `bets` | id, round_id, user_id, animal_number, animal_name, bet_amount, potential_win, is_winner, payout_amount, currency, origin, location_id, placed_by_staff_id, placed_for_user_id, shift_id, created_at, updated_at | ⚠️ | `verification_code` (R3, 10-char Crockford) is **not yet a column** — will land in a follow-up migration once G2's ticket-delivery flow ships. |
| 7 | `bets_archive` | id, round_id, user_id, animal_number, animal_name, bet_amount, potential_win, is_winner, payout_amount, created_at, updated_at, archive_batch_id, archived_at, round_number, winning_number, user_email | ✅ | Pre-taquillero archive; missing taquillero context columns is intentional. |
| 8 | `cash_movements` | id, shift_id, staff_id, location_id, user_id, type, amount, currency, balance_before, balance_after, reason, related_bet_id, created_at | ✅ | VES-only per ADR-0001. |
| 9 | `daily_game_stats` | id, date, total_rounds, total_bets_count, total_bets_amount, total_payouts, total_house_profit, highest_payout, unique_players, avg_bets_per_round, created_at, updated_at | ✅ | Pre-aggregated rollup for T6. |
| 10 | `dogblete_pool_transactions` | id, pool_id, bet_id, amount_usd, amount_ves, exchange_rate, created_at | ✅ | Dogblete pool bookkeeping. |
| 11 | `dogblete_pools` | id, pool_usd, pool_ves, status, last_dogblete_round_id, last_reset_at, last_reset_reason, created_at, updated_at | ✅ | Accumulator pool, reset rules TBD. |
| 12 | `dogblete_winners` | id, pool_id, round_id, user_id, bet_amount, currency, normal_payout, pool_share_amount, pool_share_currency, total_payout, created_at | ✅ | Dogblete payout rows. |
| 13 | `exchange_rates` | id, rate_usd_to_ves, source, fetched_at, created_at | ✅ | USD↔VES rate cache. |
| 14 | `game_rounds` | id, round_number, start_time, end_time, status, winning_number, winning_animal, total_bets_amount, total_payouts, house_profit, created_at, updated_at | ✅ | `status` is text (active/finished); see Enums. |
| 15 | `game_rounds_archive` | id, round_number, start_time, end_time, status, winning_number, winning_animal, total_bets_amount, total_payouts, house_profit, created_at, updated_at, archive_batch_id, original_bets_count, original_winners_count, archived_at | ✅ | Pre-taquillero archive. |
| 16 | `game_settings` | key (PK), value, description, updated_at | ✅ | Single-row config keyed by string. |
| 17 | `locations` | id, code, name, allowed_ips, cash_tolerance, is_active, created_at, updated_at | ✅ | Agencia table; `allowed_ips` is `text[]` for IP allow-listing. |
| 18 | `payu_payments` | id, user_id, reference_code, payu_order_id, amount_usd, currency, status, created_at, updated_at | ✅ | PayU online deposit tracking. |
| 19 | `profiles` | id, email, first_name, last_name, username, phone_number, document_type, document_number, is_adult, role, balance, balance_ves, is_online, avatar_url, created_at, updated_at | ✅ | Linked to `auth.users`; `role` is text (admin/user) — separate from `staff.role`. |
| 20 | `round_bet_stats` | id, round_id, animal_number, bet_count, total_bets, updated_at | ✅ | Per-round per-animal rollup. |
| 21 | `shifts` | id, staff_id, location_id, opened_at, closed_at, opening_float, closing_float, expected_cash, variance, variance_review_pending, status, notes, closed_by, created_at, updated_at | ✅ | G2's `variance_review_pending` column is live. |
| 22 | `staff` | id, email, first_name, last_name, role, location_id, phone_number, is_active, mfa_enrolled_at, mfa_secret, mfa_backup_codes, created_at, created_by, updated_at | ✅ | G1's 3 MFA columns are live. |
| 23 | `staff_credentials` | id, staff_id, password_hash, failed_attempts, locked_until, requires_reset, last_changed_at, created_at, updated_at | ✅ | 1:1 with `staff`. Lockout counters live here. |
| 24 | `staff_devices` | id, staff_id, device_token, device_label, enrolled_at, last_seen_at, last_seen_ip, revoked_at | ✅ | Dispositivo enrolado. |
| 25 | `staff_password_history` | id, staff_id, password_hash, created_at | ✅ | Used by `reset_staff_password` for re-use prevention (policy TBD). |
| 26 | `staff_sessions` | id, staff_id, device_id, refresh_token, expires_at, last_activity_at, revoked_at, rotated_from, ip_address, user_agent, created_at | ✅ | Sliding 12h sessions; `rotated_from` is the parent session id. |
| 27 | `ticket_deliveries` | id, bet_id, attempted_at, channel_attempted, delivery_status, error_message, retry_count, retried_by_staff_id, resolved_at | ✅ | G2 table for the async ticket-delivery retry queue. |

Plus 2 views (`all_bets` ✅ G3, `all_game_rounds` ✅ pre-existing) — see "G3 view" below.

## Enums (public schema, 5)

| # | Enum | Values | Status | Note |
|---|------|--------|--------|------|
| 1 | `actor_type` | `staff` \| `system` \| `player` | ✅ | Used by `audit_logs.actor_type`. |
| 2 | `bet_origin` | `web` \| `taquilla` | ✅ | `bets.origin`; `web` is online, `taquilla` is in-booth. |
| 3 | `cash_movement_type` | `recharge` \| `withdrawal` \| `payout` \| `adjustment_in` \| `adjustment_out` \| `opening_float` \| `closing_float` | ✅ | Drives `cash_movements.type`. |
| 4 | `shift_status` | `open` \| `closed` \| `reconciled` \| `voided` | ✅ | Drives `shifts.status`. |
| 5 | `staff_role` | `admin_super` \| `admin_financial` \| `admin_viewer` \| `taquilla_operator` | ✅ | Drives `staff.role`; admins are NOT in `auth.users`. |

> `game_rounds.status` and several other text columns are stored as `text` rather than enums (legacy from pre-T1 schemas). Not changed in T1 — out of scope per R1.

## G1 — Staff MFA columns (3 rows)

Source: G1 (#202).

| Column | Table | Type | Nullable | Status | Note |
|--------|-------|------|----------|--------|------|
| `mfa_secret` | `staff` | `text` | YES | ✅ | Base32 TOTP secret. Set by `enroll_mfa`; null until enrollment. |
| `mfa_backup_codes` | `staff` | `jsonb` | YES | ✅ | Array of `{hash, used_at?}` — 10 single-use bcrypts. |
| `mfa_enrolled_at` | `staff` | `timestamptz` | YES | ✅ | First enrollment timestamp. NULL = not enrolled. |

## G1 — Staff session RPCs (4 rows)

Source: G1 (#202). GRANTs: `GRANT EXECUTE ... TO authenticated`.

| RPC | Args | Returns | Status | Note |
|-----|------|---------|--------|------|
| `enroll_mfa` | `p_staff_id uuid, p_totp_secret text` | `TABLE(backup_code text)` | ✅ | Returns 10 single-use codes; never persisted in plain text. |
| `verify_mfa_code` | `p_staff_id uuid, p_code text` | `boolean` | ✅ | Accepts 6-digit TOTP (±1 step) or 8-char backup code. |
| `reset_staff_password` | `p_target_staff_id uuid, p_new_password_hash text` | `void` | ✅ | Admin-only (`admin_super`/`admin_financial`). Revokes all active sessions. |
| `list_active_staff_sessions` | `p_staff_id uuid` | `TABLE(session_id, device_id, device_label, last_seen_at, ip_address, user_agent, expires_at)` | ✅ | Admin-only. Used by "ya tienes un turno abierto en otro dispositivo" probe. |

## G2 — Schema changes (3 rows)

Source: G2 (#201).

| Change | Object | Detail | Status | Note |
|--------|--------|--------|--------|------|
| `variance_review_pending` | `shifts` (column) | `boolean NOT NULL DEFAULT false` | ✅ | Set to `true` when `close_shift` exceeds `locations.cash_tolerance`; cleared by admin review. |
| `ticket_deliveries` (table) | public | `id, bet_id, attempted_at, channel_attempted, delivery_status, error_message, retry_count, retried_by_staff_id, resolved_at` | ✅ | Tracks failed async deliveries (WhatsApp 360dialog first, email fallback). |
| `animal_agotado_threshold` | `game_settings` (row) | `value=50` | ✅ | Per-round threshold for marking an animal as **agotado** in the UI. |

## G3 — Indexes (7 rows, included in T1)

Source: G3 (#203). **G3 is included in T1** — landed in the same `20260809000001_g1_g2_g3_decisions.sql` migration. T7 is not opened.

| Index | Table | Columns | Status | Note |
|-------|-------|---------|--------|------|
| `idx_bets_created_at_location_id` | `bets` | `(created_at, location_id)` | ✅ | Range scan by time + agency. |
| `idx_bets_placed_by_staff_id_created_at` | `bets` | `(placed_by_staff_id, created_at)` | ✅ | Per-taquillero sales history. |
| `idx_bets_round_id_animal_number` | `bets` | `(round_id, animal_number)` | ✅ | Per-round per-animal lookup. |
| `idx_winners_created_at` | `winners` | `(created_at)` | ✅ | Time-range winner reports. |
| `idx_winners_round_id` | `winners` | `(round_id)` | ✅ | Per-round winner lookup. |
| `idx_cash_movements_shift_id_type` | `cash_movements` | `(shift_id, type)` | ✅ | Cuadre de caja rollup. |
| `idx_shifts_status_opened_at` | `shifts` | `(status, opened_at)` | ✅ | Open-shift list + history. |

> All 7 indexes use plain `CREATE INDEX IF NOT EXISTS` (no `CONCURRENTLY`) — per the T1.3 spec the remote is small (<100k rows). If the row count ever exceeds ~100k, switch to `CONCURRENTLY` in a follow-up migration.

## G3 — View (1 row, included in T1)

Source: G3 (#203).

| View | Definition | Status | Note |
|------|------------|--------|------|
| `all_bets` | `UNION ALL` of `bets` (active) + `bets_archive` (historical), with `data_source` discriminator; archive rows fill missing taquillero columns with `NULL`/defaults | ✅ | `security_invoker = on`; matches the `all_game_rounds` pattern. |

## RLS policies (6 critical tables)

| Table | Policy | Status | Note |
|-------|--------|--------|------|
| `bets` | `bets_select_own_or_admin`, `bets_select_own`, `Users can view their own bets`, `bets_admin_all`, `bets_insert_own`, `bets_insert_own_web`, `System can insert bets`, `bets_update_system` | ✅ | 8 policies total on `bets`. Players see their own; admins see all; system-only writes. |
| `staff` | `staff_select`, `staff_admin_super_manage` | ✅ | Non-admin staff see themselves; only `admin_super` writes. |
| `staff_sessions` | `staff_sessions_no_access` | ✅ | No direct table access — all flows go through RPCs (`create_staff_session`, `refresh_staff_session`, `revoke_staff_session`, `validate_staff_session`). |
| `shifts` | `shifts_select`, `shifts_update_own` | ✅ | Taquilleros see/update their own turns; admins see all. |
| `cash_movements` | `cash_movements_select` | ✅ | Read-only from client; writes via RPCs. |
| `audit_logs` | `audit_logs_select`, `audit_logs_insert` | ✅ | Append-only via trigger + RPC; `enforce_audit_append_only` blocks UPDATE/DELETE. |

> RLS is not redefined in T1. R1 (#198) confirmed the existing policies work; any gap discovered by T3/T6 becomes a separate ticket.

## Verification commands

| Action | Command | Note |
|--------|---------|------|
| Get a fresh DB password | Supabase Dashboard → Project → Settings → Database → "Reset database password" | Save it in your password manager; not committed. |
| Link the local repo to the remote project (one-time) | `supabase link --project-ref fohhkvxoqinzsxxaisob` | Already linked on this branch (see `supabase/config.toml`). Re-run only if the link is lost. |
| Verify schema is in sync (this ticket) | `bash scripts/verify-schema-sync.sh` | Exits 0 on no drift, 1 on drift (prints the diff). Run with `SUPABASE_DB_PASSWORD` set or via the linked project's saved credentials. |
| Regenerate TS types after a pull | `supabase gen types typescript --linked > supabase/types/database.ts` | Hand-check that the diff is the only change. |
| Run the type check against the generated types | `pnpm tsc --noEmit` | Green means `supabase/types/database.ts` agrees with the rest of the repo. |

## Ticket ↔ source map

- R1 (#198) — what's in the remote.
- G1 (#202) — `staff.mfa_*` columns + 4 RPCs (rows above).
- G2 (#201) — `shifts.variance_review_pending`, `ticket_deliveries`, `game_settings.animal_agotado_threshold` (rows above).
- G3 (#203) — 7 indexes + `all_bets` view (rows above; **included in T1**).
- R3 (#200) — `bets.verification_code` format decided (Crockford 10 chars). Column itself is **not yet migrated** — see ⚠️ on the `bets` row above. Lands in a follow-up migration when G2's ticket-delivery flow ships.

## Cross-references

- [T1 spec](./T1-spec.md)
- [CONTEXT.md](../../CONTEXT.md) — domain glossary used in the column descriptions above.
- [ADR-0001](../adr/0001-cash-drawer-ves-only.md) — VES-only rule for `shifts.opening_float` and `bets.currency='VES'`.
- [Wayfinder map (#197)](https://github.com/F1shing-Bugs/LotoPetsPlay/issues/197) — T1 unblocks T3, T4, T5, T6, C2.
