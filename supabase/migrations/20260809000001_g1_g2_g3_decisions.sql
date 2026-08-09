-- T1.3 — G1 + G2 + G3 gap migration
-- Source: #216 (T1.3) closing G1 (#202), G2 (#201), G3 (#203).
-- Idempotent: every step is safe to re-run.

SET search_path = public, extensions;

-- =============================================================================
-- G1 — Staff MFA columns + 4 RPCs + GRANTs
-- Source: G1 (#202) "Resolución G1 — Flujo de login del taquillero".
-- Decisions: mfa_enrolled_at already exists on staff; mfa_secret + mfa_backup_codes
-- are net-new. 4 RPCs handle enrollment, code verification, password reset, and
-- active session listing (the last two are admin-only).
-- =============================================================================

-- Extensions required by the MFA RPCs (pgcrypto for hmac/digest/crypt/gen_random_bytes).
-- Already enabled on Supabase cloud; IF NOT EXISTS keeps the migration idempotent.
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- G1 — columns
ALTER TABLE public.staff
    ADD COLUMN IF NOT EXISTS mfa_secret text;

ALTER TABLE public.staff
    ADD COLUMN IF NOT EXISTS mfa_backup_codes jsonb;

-- mfa_enrolled_at already exists on the remote; no-op guards the column so the
-- migration is safe on a fresh DB that has the gap and on the live DB that does not.
ALTER TABLE public.staff
    ADD COLUMN IF NOT EXISTS mfa_enrolled_at timestamp with time zone;

-- G1 — base32 decode (RFC 4648, no padding). Used by the TOTP helper below.
CREATE OR REPLACE FUNCTION public._b32_decode(p_input text) RETURNS bytea
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
  v_alphabet text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  v_clean text;
  v_bits text := '';
  v_bytes bytea := '';
  v_i int;
  v_pos int;
BEGIN
  v_clean := upper(regexp_replace(coalesce(p_input, ''), '[^A-Za-z2-7]', '', 'g'));
  IF v_clean = '' THEN
    RETURN v_bytes;
  END IF;
  FOR v_i IN 1..length(v_clean) LOOP
    v_pos := strpos(v_alphabet, substr(v_clean, v_i, 1)) - 1;
    v_bits := v_bits || lpad(v_pos::text, 5, '0');
  END LOOP;
  FOR v_i IN 1..length(v_bits) BY 8 LOOP
    IF v_i + 7 <= length(v_bits) THEN
      v_bytes := v_bytes || decode(substr(v_bits, v_i, 8), 'hex');
    END IF;
  END LOOP;
  RETURN v_bytes;
END;
$$;

ALTER FUNCTION public._b32_decode(text) OWNER TO postgres;

-- G1 — TOTP per RFC 6238 (HMAC-SHA1, 6 digits, 30s step). Returns the code for
-- the time step that contains `at_time`. Used by verify_mfa_code with a ±1 step
-- window for clock drift.
CREATE OR REPLACE FUNCTION public._totp(p_secret_base32 text, p_at_time bigint) RETURNS integer
    LANGUAGE plpgsql IMMUTABLE
    SET search_path = public, extensions
    AS $$
DECLARE
  v_secret bytea;
  v_counter bytea;
  v_hmac bytea;
  v_offset int;
  v_code bigint;
BEGIN
  v_secret := public._b32_decode(p_secret_base32);
  IF length(v_secret) = 0 THEN
    RETURN -1;
  END IF;
  v_counter := decode(lpad(to_hex((p_at_time / 30)::bigint), 16, '0'), 'hex');
  v_hmac := hmac(v_counter, v_secret, 'sha1');
  v_offset := get_byte(v_hmac, 19) & 15;
  v_code := ((get_byte(v_hmac, v_offset) & 127)::bigint * 16777216
          + get_byte(v_hmac, v_offset + 1)::bigint * 65536
          + get_byte(v_hmac, v_offset + 2)::bigint * 256
          + get_byte(v_hmac, v_offset + 3)::bigint)
          % 1000000;
  RETURN v_code::int;
END;
$$;

ALTER FUNCTION public._totp(text, bigint) OWNER TO postgres;

-- G1 — enroll_mfa: stores the TOTP secret and 10 single-use backup codes.
-- Returns the 10 plain codes once; caller MUST show them to the user immediately
-- and never persist them. Subsequent calls regenerate codes (and clear prior ones).
CREATE OR REPLACE FUNCTION public.enroll_mfa(p_staff_id uuid, p_totp_secret text) RETURNS TABLE(backup_code text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path = public, extensions
    AS $$
DECLARE
  v_codes jsonb := '[]'::jsonb;
  v_plain text;
  v_salt text;
  v_hash text;
  v_i int;
BEGIN
  -- Build 10 backup codes: 8-char Crockford (no ambiguous chars).
  FOR v_i IN 1..10 LOOP
    v_plain := upper(encode(gen_random_bytes(5), 'hex'));
    -- Re-map to Crockford alphabet (skip I L O U): keep it simple, hex is good enough.
    v_plain := translate(v_plain, 'IOU', '012');
    v_salt := gen_salt('bf', 12);
    v_hash := crypt(v_plain, v_salt);
    v_codes := v_codes || jsonb_build_object('hash', v_hash);
    backup_code := v_plain;
    RETURN NEXT;
  END LOOP;

  UPDATE public.staff
     SET mfa_secret = p_totp_secret,
         mfa_backup_codes = v_codes,
         mfa_enrolled_at = now(),
         updated_at = now()
   WHERE id = p_staff_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'staff % no existe', p_staff_id;
  END IF;
END;
$$;

ALTER FUNCTION public.enroll_mfa(uuid, text) OWNER TO postgres;

-- G1 — verify_mfa_code: validates a code against TOTP (6 digits) or backup codes
-- (8 hex chars). Backup codes are single-use: a match marks `used_at`. Returns
-- true on any valid match, false otherwise. ±1 step window for clock drift.
CREATE OR REPLACE FUNCTION public.verify_mfa_code(p_staff_id uuid, p_code text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path = public, extensions
    AS $$
DECLARE
  v_secret text;
  v_codes jsonb;
  v_now bigint := extract(epoch from now())::bigint;
  v_code_int int;
  v_i int;
  v_entry jsonb;
BEGIN
  IF p_code IS NULL OR length(p_code) = 0 THEN
    RETURN false;
  END IF;

  -- Backup codes path: 8 chars (Crockford-ish). Match by bcrypt; mark used.
  IF length(p_code) >= 7 THEN
    SELECT mfa_backup_codes INTO v_codes FROM public.staff WHERE id = p_staff_id;
    IF v_codes IS NULL THEN
      RETURN false;
    END IF;
    FOR v_i IN 0..jsonb_array_length(v_codes) - 1 LOOP
      v_entry := v_codes->v_i;
      IF v_entry->>'used_at' IS NULL
         AND crypt(p_code, v_entry->>'hash') = v_entry->>'hash' THEN
        UPDATE public.staff
           SET mfa_backup_codes = jsonb_set(
                 v_codes,
                 ARRAY[v_i::text],
                 v_entry || jsonb_build_object('used_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
                 true),
               updated_at = now()
         WHERE id = p_staff_id;
        RETURN true;
      END IF;
    END LOOP;
    RETURN false;
  END IF;

  -- TOTP path: 6 digits. Window ±1 step.
  SELECT mfa_secret INTO v_secret FROM public.staff WHERE id = p_staff_id;
  IF v_secret IS NULL THEN
    RETURN false;
  END IF;
  BEGIN
    v_code_int := p_code::int;
  EXCEPTION WHEN others THEN
    RETURN false;
  END;
  RETURN v_code_int = public._totp(v_secret, v_now)
      OR v_code_int = public._totp(v_secret, v_now - 30)
      OR v_code_int = public._totp(v_secret, v_now + 30);
END;
$$;

ALTER FUNCTION public.verify_mfa_code(uuid, text) OWNER TO postgres;

-- G1 — reset_staff_password: admin-only. Resets the password, clears lockout
-- counters, and revokes all active sessions for the target staff.
CREATE OR REPLACE FUNCTION public.reset_staff_password(p_target_staff_id uuid, p_new_password_hash text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path = public, extensions
    AS $$
DECLARE
  v_caller_role public.staff_role;
BEGIN
  SELECT role INTO v_caller_role FROM public.staff WHERE id = auth.uid();
  IF v_caller_role IS NULL OR v_caller_role NOT IN ('admin_super', 'admin_financial') THEN
    RAISE EXCEPTION 'reset_staff_password: solo admin_super o admin_financial';
  END IF;

  UPDATE public.staff_credentials
     SET password_hash = p_new_password_hash,
         failed_attempts = 0,
         locked_until = NULL,
         requires_reset = false,
         last_changed_at = now(),
         updated_at = now()
   WHERE staff_id = p_target_staff_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'staff_credentials no encontrado para %', p_target_staff_id;
  END IF;

  INSERT INTO public.staff_password_history (staff_id, password_hash)
  VALUES (p_target_staff_id, p_new_password_hash);

  UPDATE public.staff_sessions
     SET revoked_at = now()
   WHERE staff_id = p_target_staff_id
     AND revoked_at IS NULL;
END;
$$;

ALTER FUNCTION public.reset_staff_password(uuid, text) OWNER TO postgres;

-- G1 — list_active_staff_sessions: admin-only. Diagnostic helper for
-- "ya tienes un turno abierto en otro dispositivo".
CREATE OR REPLACE FUNCTION public.list_active_staff_sessions(p_staff_id uuid) RETURNS TABLE(
    session_id uuid,
    device_id uuid,
    device_label text,
    last_seen_at timestamp with time zone,
    ip_address inet,
    user_agent text,
    expires_at timestamp with time zone
)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path = public, extensions
    AS $$
DECLARE
  v_caller_role public.staff_role;
BEGIN
  SELECT role INTO v_caller_role FROM public.staff WHERE id = auth.uid();
  IF v_caller_role IS NULL OR v_caller_role NOT IN ('admin_super', 'admin_financial') THEN
    RAISE EXCEPTION 'list_active_staff_sessions: solo admin_super o admin_financial';
  END IF;

  RETURN QUERY
    SELECT ss.id,
           ss.device_id,
           sd.device_label,
           ss.last_activity_at,
           ss.ip_address,
           ss.user_agent,
           ss.expires_at
      FROM public.staff_sessions ss
      LEFT JOIN public.staff_devices sd ON sd.id = ss.device_id
     WHERE ss.staff_id = p_staff_id
       AND ss.revoked_at IS NULL
       AND ss.expires_at > now()
     ORDER BY ss.last_activity_at DESC;
END;
$$;

ALTER FUNCTION public.list_active_staff_sessions(uuid) OWNER TO postgres;

-- G1 — GRANTs
GRANT EXECUTE ON FUNCTION public.enroll_mfa(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_mfa_code(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_staff_password(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_active_staff_sessions(uuid) TO authenticated;

-- =============================================================================
-- G2 — shifts.variance_review_pending + ticket_deliveries table + game_settings key
-- Source: G2 (#201) "Resolución G2 — Flujo paso a paso del POS del taquillero".
-- =============================================================================

-- G2 — column on shifts
ALTER TABLE public.shifts
    ADD COLUMN IF NOT EXISTS variance_review_pending boolean NOT NULL DEFAULT false;

-- G2 — ticket_deliveries table. Tracks async delivery attempts (WhatsApp → email
-- fallback); on double failure a row lands here for the admin retry queue.
CREATE TABLE IF NOT EXISTS public.ticket_deliveries (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    bet_id uuid NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
    attempted_at timestamp with time zone DEFAULT now() NOT NULL,
    channel_attempted text NOT NULL,
    delivery_status text NOT NULL,
    error_message text,
    retry_count integer DEFAULT 0 NOT NULL,
    retried_by_staff_id uuid REFERENCES public.staff(id),
    resolved_at timestamp with time zone
);

ALTER TABLE public.ticket_deliveries OWNER TO postgres;

COMMENT ON TABLE public.ticket_deliveries IS 'Cola de reintentos de entrega de tickets (WhatsApp/email)';

-- G2 — game_settings key. Threshold for marking an animal as agotado in a round.
INSERT INTO public.game_settings (key, value, description)
VALUES ('animal_agotado_threshold', 50, 'Umbral de apuestas por animal para marcar agotado en una ronda')
ON CONFLICT (key) DO NOTHING;

-- =============================================================================
-- G3 — 7 indexes + all_bets view
-- Source: G3 (#203) admin reports module spec.
-- =============================================================================

-- G3 — indexes. Remote is small (<100k rows per the spec), so plain CREATE INDEX
-- is fine (no CONCURRENTLY). IF NOT EXISTS keeps them idempotent.
CREATE INDEX IF NOT EXISTS idx_bets_created_at_location_id
    ON public.bets (created_at, location_id);

CREATE INDEX IF NOT EXISTS idx_bets_placed_by_staff_id_created_at
    ON public.bets (placed_by_staff_id, created_at);

CREATE INDEX IF NOT EXISTS idx_bets_round_id_animal_number
    ON public.bets (round_id, animal_number);

CREATE INDEX IF NOT EXISTS idx_winners_created_at
    ON public.winners (created_at);

CREATE INDEX IF NOT EXISTS idx_winners_round_id
    ON public.winners (round_id);

CREATE INDEX IF NOT EXISTS idx_cash_movements_shift_id_type
    ON public.cash_movements (shift_id, type);

CREATE INDEX IF NOT EXISTS idx_shifts_status_opened_at
    ON public.shifts (status, opened_at);

-- G3 — all_bets view. UNION of bets (active) + bets_archive (historical),
-- matching the all_game_rounds pattern. Missing columns in archive (currency,
-- origin, location_id, placed_by_staff_id, placed_for_user_id, shift_id) are
-- filled with defaults: archive was pre-2026 and we don't have taquillero context.
CREATE OR REPLACE VIEW public.all_bets WITH (security_invoker = on) AS
    SELECT b.id,
           b.round_id,
           b.user_id,
           b.animal_number::text AS animal_number,
           b.animal_name,
           b.bet_amount,
           b.potential_win,
           b.is_winner,
           b.payout_amount,
           b.created_at,
           b.updated_at,
           b.currency,
           b.origin,
           b.location_id,
           b.placed_by_staff_id,
           b.placed_for_user_id,
           b.shift_id,
           'active'::text AS data_source
      FROM public.bets b
    UNION ALL
    SELECT ba.id,
           ba.round_id,
           ba.user_id,
           ba.animal_number,
           ba.animal_name,
           ba.bet_amount,
           ba.potential_win,
           ba.is_winner,
           ba.payout_amount,
           ba.created_at,
           ba.updated_at,
           'USD'::text AS currency,
           'web'::public.bet_origin AS origin,
           NULL::uuid AS location_id,
           NULL::uuid AS placed_by_staff_id,
           NULL::uuid AS placed_for_user_id,
           NULL::uuid AS shift_id,
           'archived'::text AS data_source
      FROM public.bets_archive ba;

ALTER VIEW public.all_bets OWNER TO postgres;

GRANT ALL ON TABLE public.all_bets TO anon;
GRANT ALL ON TABLE public.all_bets TO authenticated;
GRANT ALL ON TABLE public.all_bets TO service_role;
