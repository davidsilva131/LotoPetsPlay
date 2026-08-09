


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."actor_type" AS ENUM (
    'staff',
    'system',
    'player'
);


ALTER TYPE "public"."actor_type" OWNER TO "postgres";


CREATE TYPE "public"."bet_origin" AS ENUM (
    'web',
    'taquilla'
);


ALTER TYPE "public"."bet_origin" OWNER TO "postgres";


CREATE TYPE "public"."cash_movement_type" AS ENUM (
    'recharge',
    'withdrawal',
    'payout',
    'adjustment_in',
    'adjustment_out',
    'opening_float',
    'closing_float'
);


ALTER TYPE "public"."cash_movement_type" OWNER TO "postgres";


CREATE TYPE "public"."shift_status" AS ENUM (
    'open',
    'closed',
    'reconciled',
    'voided'
);


ALTER TYPE "public"."shift_status" OWNER TO "postgres";


CREATE TYPE "public"."staff_role" AS ENUM (
    'admin_super',
    'admin_financial',
    'admin_viewer',
    'taquilla_operator'
);


ALTER TYPE "public"."staff_role" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_b32_decode"("p_input" "text") RETURNS "bytea"
    LANGUAGE "plpgsql" IMMUTABLE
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


ALTER FUNCTION "public"."_b32_decode"("p_input" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_totp"("p_secret_base32" "text", "p_at_time" bigint) RETURNS integer
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO 'public', 'extensions'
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


ALTER FUNCTION "public"."_totp"("p_secret_base32" "text", "p_at_time" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_balance"("user_uuid" "uuid", "amount" numeric) RETURNS numeric
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN update_user_balance(user_uuid, amount, 'add');
END;
$$;


ALTER FUNCTION "public"."add_balance"("user_uuid" "uuid", "amount" numeric) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."archive_old_game_data"("p_days_to_keep" integer DEFAULT 7, "p_batch_size" integer DEFAULT 100) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_batch_id UUID;
  v_cutoff_date TIMESTAMPTZ;
  v_rounds_archived INTEGER := 0;
  v_bets_archived INTEGER := 0;
  v_transactions_archived INTEGER := 0;
  v_round_ids UUID[];
  v_oldest_date TIMESTAMPTZ;
  v_newest_date TIMESTAMPTZ;
BEGIN
  -- Crear lote de archivo
  INSERT INTO public.archive_batches (status)
  VALUES ('in_progress')
  RETURNING id INTO v_batch_id;

  -- Fecha de corte (todo lo anterior a esta fecha se archiva)
  v_cutoff_date := NOW() - (p_days_to_keep || ' days')::INTERVAL;

  -- Obtener rondas a archivar (finalizadas y fuera del per├¡odo de retenci├│n)
  SELECT ARRAY_AGG(id ORDER BY start_time)
  INTO v_round_ids
  FROM (
    SELECT id, start_time
    FROM public.game_rounds
    WHERE status = 'finished'
      AND end_time < v_cutoff_date
    ORDER BY start_time
    LIMIT p_batch_size
  ) rounds;

  -- Si no hay nada que archivar, terminar
  IF v_round_ids IS NULL OR array_length(v_round_ids, 1) IS NULL THEN
    UPDATE public.archive_batches
    SET status = 'completed',
        completed_at = NOW(),
        rounds_archived = 0,
        bets_archived = 0,
        transactions_archived = 0
    WHERE id = v_batch_id;

    RETURN jsonb_build_object(
      'success', true,
      'message', 'No hay datos para archivar',
      'batch_id', v_batch_id
    );
  END IF;

  -- Obtener rango de fechas
  SELECT MIN(start_time), MAX(start_time)
  INTO v_oldest_date, v_newest_date
  FROM public.game_rounds
  WHERE id = ANY(v_round_ids);

  -- ============================================
  -- PASO 1: Archivar game_rounds
  -- ============================================
  INSERT INTO public.game_rounds_archive (
    id, round_number, start_time, end_time, status,
    winning_number, winning_animal, total_bets_amount,
    total_payouts, house_profit, created_at, updated_at,
    archive_batch_id, original_bets_count, original_winners_count
  )
  SELECT 
    gr.id, gr.round_number, gr.start_time, gr.end_time, gr.status,
    gr.winning_number, gr.winning_animal, COALESCE(gr.total_bets_amount, 0),
    COALESCE(gr.total_payouts, 0), COALESCE(gr.house_profit, 0),
    gr.created_at, gr.updated_at,
    v_batch_id,
    (SELECT COUNT(*) FROM public.bets WHERE round_id = gr.id),
    (SELECT COUNT(*) FROM public.bets WHERE round_id = gr.id AND is_winner = true)
  FROM public.game_rounds gr
  WHERE gr.id = ANY(v_round_ids);

  GET DIAGNOSTICS v_rounds_archived = ROW_COUNT;

  -- ============================================
  -- PASO 2: Archivar bets con datos desnormalizados
  -- ============================================
  INSERT INTO public.bets_archive (
    id, round_id, user_id, animal_number, animal_name,
    bet_amount, potential_win, is_winner, payout_amount,
    created_at, updated_at, archive_batch_id,
    round_number, winning_number, user_email
  )
  SELECT 
    b.id, b.round_id, b.user_id, b.animal_number, b.animal_name,
    b.bet_amount, b.potential_win, b.is_winner, b.payout_amount,
    b.created_at, b.updated_at, v_batch_id,
    gr.round_number, gr.winning_number, p.email
  FROM public.bets b
  JOIN public.game_rounds gr ON gr.id = b.round_id
  LEFT JOIN public.profiles p ON p.id = b.user_id
  WHERE b.round_id = ANY(v_round_ids);

  GET DIAGNOSTICS v_bets_archived = ROW_COUNT;

  -- ============================================
  -- PASO 3: Archivar balance_transactions relacionadas
  -- ============================================
  INSERT INTO public.balance_transactions_archive (
    id, user_id, previous_balance, new_balance, amount,
    transaction_type, reference_id, description, created_at,
    archive_batch_id, user_email
  )
  SELECT 
    bt.id, bt.user_id, bt.previous_balance, bt.new_balance, bt.amount,
    bt.transaction_type, bt.reference_id, bt.description, bt.created_at,
    v_batch_id, p.email
  FROM public.balance_transactions bt
  LEFT JOIN public.profiles p ON p.id = bt.user_id
  WHERE bt.reference_id IN (SELECT id FROM public.bets WHERE round_id = ANY(v_round_ids));

  GET DIAGNOSTICS v_transactions_archived = ROW_COUNT;

  -- ============================================
  -- PASO 4: Eliminar datos de tablas activas
  -- (En orden correcto por foreign keys)
  -- ============================================
  
  -- Eliminar transacciones de balance
  DELETE FROM public.balance_transactions
  WHERE reference_id IN (SELECT id FROM public.bets WHERE round_id = ANY(v_round_ids));

  -- Eliminar estad├¡sticas de ronda
  DELETE FROM public.round_bet_stats WHERE round_id = ANY(v_round_ids);

  -- Eliminar apuestas
  DELETE FROM public.bets WHERE round_id = ANY(v_round_ids);

  -- Eliminar rondas
  DELETE FROM public.game_rounds WHERE id = ANY(v_round_ids);

  -- ============================================
  -- PASO 5: Actualizar registro del lote
  -- ============================================
  UPDATE public.archive_batches
  SET status = 'completed',
      completed_at = NOW(),
      rounds_archived = v_rounds_archived,
      bets_archived = v_bets_archived,
      transactions_archived = v_transactions_archived,
      date_range_start = v_oldest_date,
      date_range_end = v_newest_date
  WHERE id = v_batch_id;

  RETURN jsonb_build_object(
    'success', true,
    'batch_id', v_batch_id,
    'rounds_archived', v_rounds_archived,
    'bets_archived', v_bets_archived,
    'transactions_archived', v_transactions_archived,
    'date_range', jsonb_build_object(
      'from', v_oldest_date,
      'to', v_newest_date
    ),
    'message', format('Archivadas %s rondas, %s apuestas y %s transacciones', 
                      v_rounds_archived, v_bets_archived, v_transactions_archived)
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Marcar lote como fallido
    UPDATE public.archive_batches
    SET status = 'failed',
        completed_at = NOW(),
        error_message = SQLERRM
    WHERE id = v_batch_id;

    RETURN jsonb_build_object(
      'success', false,
      'batch_id', v_batch_id,
      'error', SQLERRM
    );
END;
$$;


ALTER FUNCTION "public"."archive_old_game_data"("p_days_to_keep" integer, "p_batch_size" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."archive_old_game_data"("p_days_to_keep" integer, "p_batch_size" integer) IS 'Archiva rondas finalizadas m├ís antiguas que X d├¡as. 
   Par├ímetros: p_days_to_keep (default 7), p_batch_size (default 100)';



CREATE OR REPLACE FUNCTION "public"."audit_log"("p_action" "text", "p_target_type" "text", "p_target_id" "text" DEFAULT NULL::"text", "p_before" "jsonb" DEFAULT NULL::"jsonb", "p_after" "jsonb" DEFAULT NULL::"jsonb", "p_chain_id" bigint DEFAULT 1) RETURNS bigint
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_id         bigint;
  v_seq        bigint;
  v_prev_hash  text;
  v_hash       text;
  v_staff      staff%ROWTYPE;
  v_payload    text;
BEGIN
  -- seq incremental por chain
  SELECT COALESCE(MAX(seq), 0) + 1 INTO v_seq FROM audit_logs WHERE chain_id = p_chain_id;
  -- prev_hash de la ´┐¢ltima row de la cadena
  SELECT hash INTO v_prev_hash FROM audit_logs WHERE chain_id = p_chain_id ORDER BY seq DESC LIMIT 1;

  -- Actor actual
  SELECT * INTO v_staff FROM staff WHERE id = auth.uid();

  -- Payload a hashear: prev_hash || seq || action || target || before || after || timestamp
  v_payload := COALESCE(v_prev_hash, '') || '|' || v_seq || '|' || p_action || '|' || p_target_type
    || '|' || COALESCE(p_target_id, '') || '|' || COALESCE(p_before::text, '')
    || '|' || COALESCE(p_after::text, '') || '|' || extract(epoch from now())::text;
  v_hash := encode(digest(v_payload, 'sha256'), 'hex');

  INSERT INTO audit_logs (
    chain_id, seq, actor_type, actor_id, actor_role, action, target_type, target_id,
    before, after, ip, location_id, shift_id, prev_hash, hash
  )
  VALUES (
    p_chain_id, v_seq,
    CASE WHEN v_staff.id IS NOT NULL THEN 'staff' ELSE 'system' END,
    v_staff.id, v_staff.role,
    p_action, p_target_type, p_target_id, p_before, p_after,
    client_ip_text()::inet, v_staff.location_id, NULL, v_prev_hash, v_hash
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;


ALTER FUNCTION "public"."audit_log"("p_action" "text", "p_target_type" "text", "p_target_id" "text", "p_before" "jsonb", "p_after" "jsonb", "p_chain_id" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."auto_finish_game_round"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    v_winning_number TEXT;
    v_winning_animal TEXT;
    v_total_payouts NUMERIC := 0;
    v_house_profit NUMERIC := 0;
    v_bet RECORD;
    v_multiplier NUMERIC;
    v_win_amount NUMERIC;
    v_bet_number INTEGER;
    v_winning_number_int INTEGER;
    v_lower_adjacent INTEGER;
    v_upper_adjacent INTEGER;
    v_dog_number TEXT := '27';
    v_win_multiplier NUMERIC := 50;
    v_dogblette_multiplier NUMERIC := 100;
    v_approximation_multiplier NUMERIC := 5;

    -- DOGBLETE: variables para piscina
    v_dogblete_day INTEGER;
    v_dogblete_hour INTEGER;
    v_start_hour INTEGER;
    v_start_dow INTEGER;
    v_is_dogblete_round BOOLEAN;
    v_active_pool RECORD;
    v_perro_bet RECORD;
    v_total_perro_usd NUMERIC;
    v_total_pool_usd NUMERIC;
    v_pool_share NUMERIC;
    v_exchange_rate NUMERIC;
    v_bet_usd_equivalent NUMERIC;
BEGIN
    IF NEW.status = 'active' AND NEW.end_time IS NOT NULL AND NEW.end_time <= NOW() THEN
        
        SELECT COALESCE(value::NUMERIC, 50) INTO v_win_multiplier 
        FROM game_settings WHERE key = 'win_multiplier';
        
        SELECT COALESCE(value::NUMERIC, 100) INTO v_dogblette_multiplier 
        FROM game_settings WHERE key = 'dogblette_multiplier';
        
        SELECT COALESCE(value::NUMERIC, 5) INTO v_approximation_multiplier 
        FROM game_settings WHERE key = 'approximation_multiplier';
        
        v_win_multiplier := COALESCE(v_win_multiplier, 50);
        v_dogblette_multiplier := COALESCE(v_dogblette_multiplier, 100);
        v_approximation_multiplier := COALESCE(v_approximation_multiplier, 5);
        
        -- Generar n├║mero ganador
        v_winning_number := LPAD(FLOOR(RANDOM() * 80)::TEXT, 2, '0');
        
        -- Buscar nombre del animal ganador
        SELECT name INTO v_winning_animal
        FROM (
            SELECT '00' as number, 'Ballena' as name UNION ALL
            SELECT '01', 'Carnero' UNION ALL
            SELECT '02', 'Toro' UNION ALL
            SELECT '03', 'Ciempi├®s' UNION ALL
            SELECT '04', 'Alacr├ín' UNION ALL
            SELECT '05', 'Le├│n' UNION ALL
            SELECT '06', 'Rana' UNION ALL
            SELECT '07', 'Perico' UNION ALL
            SELECT '08', 'Rat├│n' UNION ALL
            SELECT '09', '├üguila' UNION ALL
            SELECT '10', 'Tigre' UNION ALL
            SELECT '11', 'Gato' UNION ALL
            SELECT '12', 'Caballo' UNION ALL
            SELECT '13', 'Mono' UNION ALL
            SELECT '14', 'Paloma' UNION ALL
            SELECT '15', 'Zorro' UNION ALL
            SELECT '16', 'Oso' UNION ALL
            SELECT '17', 'Pavo' UNION ALL
            SELECT '18', 'Burro' UNION ALL
            SELECT '19', 'Chivo' UNION ALL
            SELECT '20', 'Cochino' UNION ALL
            SELECT '21', 'Gallo' UNION ALL
            SELECT '22', 'Camello' UNION ALL
            SELECT '23', 'Cebra' UNION ALL
            SELECT '24', 'Iguana' UNION ALL
            SELECT '25', 'Gallina' UNION ALL
            SELECT '26', 'Vaca' UNION ALL
            SELECT '27', 'Perro' UNION ALL
            SELECT '28', 'Zamuro' UNION ALL
            SELECT '29', 'Elefante' UNION ALL
            SELECT '30', 'Caim├ín' UNION ALL
            SELECT '31', 'Lapa' UNION ALL
            SELECT '32', 'Ardilla' UNION ALL
            SELECT '33', 'Pescado' UNION ALL
            SELECT '34', 'Venado' UNION ALL
            SELECT '35', 'Jirafa' UNION ALL
            SELECT '36', 'Cascabel' UNION ALL
            SELECT '37', 'Morrocoy' UNION ALL
            SELECT '38', 'B├║falo' UNION ALL
            SELECT '39', 'Lechuza' UNION ALL
            SELECT '40', 'Avispa' UNION ALL
            SELECT '41', 'Canguro' UNION ALL
            SELECT '42', 'Tuc├ín' UNION ALL
            SELECT '43', 'Mariposa' UNION ALL
            SELECT '44', 'Chig├╝ire' UNION ALL
            SELECT '45', 'Garza' UNION ALL
            SELECT '46', 'Puma' UNION ALL
            SELECT '47', 'Pavo Real' UNION ALL
            SELECT '48', 'Puerco Esp├¡n' UNION ALL
            SELECT '49', 'Pereza' UNION ALL
            SELECT '50', 'Canario' UNION ALL
            SELECT '51', 'Pel├¡cano' UNION ALL
            SELECT '52', 'Pulpo' UNION ALL
            SELECT '53', 'Caracol' UNION ALL
            SELECT '54', 'Grillo' UNION ALL
            SELECT '55', 'Oso Hormiguero' UNION ALL
            SELECT '56', 'Tibur├│n' UNION ALL
            SELECT '57', 'Payo' UNION ALL
            SELECT '58', 'Hormiga' UNION ALL
            SELECT '59', 'Pantera' UNION ALL
            SELECT '60', 'Camale├│n' UNION ALL
            SELECT '61', 'Panda' UNION ALL
            SELECT '62', 'Cachicamo' UNION ALL
            SELECT '63', 'Cangrejo' UNION ALL
            SELECT '64', 'Gavil├ín' UNION ALL
            SELECT '65', 'Ara├▒a' UNION ALL
            SELECT '66', 'Lobo' UNION ALL
            SELECT '67', 'Avestruz' UNION ALL
            SELECT '68', 'Jaguar' UNION ALL
            SELECT '69', 'Conejo' UNION ALL
            SELECT '70', 'Bisonte' UNION ALL
            SELECT '71', 'Guacamaya' UNION ALL
            SELECT '72', 'Gorila' UNION ALL
            SELECT '73', 'Hipop├│tamo' UNION ALL
            SELECT '74', 'Turpial' UNION ALL
            SELECT '75', 'B├║ho' UNION ALL
            SELECT '76', 'Rinoceronte' UNION ALL
            SELECT '77', 'Ping├╝ino' UNION ALL
            SELECT '78', 'C├│ndor Andino' UNION ALL
            SELECT '79', 'Murci├®lago'
        ) animals WHERE number = v_winning_number;

        v_winning_number_int := v_winning_number::INTEGER;
        
        v_lower_adjacent := CASE WHEN v_winning_number_int = 0 THEN NULL ELSE v_winning_number_int - 1 END;
        v_upper_adjacent := CASE WHEN v_winning_number_int = 79 THEN NULL ELSE v_winning_number_int + 1 END;

        -- Loop de bets: acreditar 100x, 50x, 5x
        FOR v_bet IN 
            SELECT b.*, p.balance as current_balance
            FROM bets b
            JOIN profiles p ON p.id = b.user_id
            WHERE b.round_id = NEW.id
        LOOP
            v_bet_number := v_bet.animal_number::INTEGER;
            v_win_amount := 0;
            v_multiplier := 0;

            IF v_bet.animal_number = v_winning_number THEN
                IF v_winning_number = v_dog_number THEN
                    v_multiplier := v_dogblette_multiplier;
                ELSE
                    v_multiplier := v_win_multiplier;
                END IF;
                v_win_amount := v_bet.bet_amount * v_multiplier;
            ELSIF (v_lower_adjacent IS NOT NULL AND v_bet_number = v_lower_adjacent) OR
                  (v_upper_adjacent IS NOT NULL AND v_bet_number = v_upper_adjacent) THEN
                v_multiplier := v_approximation_multiplier;
                v_win_amount := v_bet.bet_amount * v_multiplier;
            END IF;

            IF v_win_amount > 0 THEN
                UPDATE profiles SET balance = balance + v_win_amount, updated_at = NOW() WHERE id = v_bet.user_id;
                INSERT INTO winners (round_id, user_id, bet_id, animal_number, animal_name, bet_amount, win_amount, multiplier)
                VALUES (NEW.id, v_bet.user_id, v_bet.id, v_bet.animal_number, v_bet.animal_name, v_bet.bet_amount, v_win_amount, v_multiplier);
                UPDATE bets SET is_winner = true, payout_amount = v_win_amount, updated_at = NOW() WHERE id = v_bet.id;
                v_total_payouts := v_total_payouts + v_win_amount;
            ELSE
                UPDATE bets SET is_winner = false, payout_amount = 0, updated_at = NOW() WHERE id = v_bet.id;
            END IF;
        END LOOP;

        v_house_profit := COALESCE(NEW.total_bets_amount, 0) - v_total_payouts;

        -- ============================================
        -- DOGBLETE: Distribuir o resetear piscina
        -- ============================================

        -- Obtener configuraci├│n del sorteo semanal
        SELECT COALESCE(value::INTEGER, 6) INTO v_dogblete_day FROM game_settings WHERE key = 'dogblete_day';
        SELECT COALESCE(value::INTEGER, 20) INTO v_dogblete_hour FROM game_settings WHERE key = 'dogblete_hour';

        -- Determinar si esta ronda es la del Dogblete (d├¡a + hora)
        v_start_hour := EXTRACT(HOUR FROM NEW.start_time);
        v_start_dow := EXTRACT(DOW FROM NEW.start_time);
        v_is_dogblete_round := (v_start_dow = v_dogblete_day AND v_start_hour = v_dogblete_hour);

        -- Obtener tasa de cambio actual
        SELECT rate_usd_to_ves INTO v_exchange_rate
        FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1;

        IF v_exchange_rate IS NULL OR v_exchange_rate <= 0 THEN
          v_exchange_rate := 36.5;
        END IF;

        -- Obtener piscina activa
        SELECT * INTO v_active_pool FROM dogblete_pools WHERE status = 'active' LIMIT 1;

        IF v_winning_number = v_dog_number THEN
            -- ============================================
            -- PERRO Sali├│ GANADOR
            -- ============================================

            IF v_is_dogblete_round AND v_active_pool IS NOT NULL THEN
                -- DOGBLETE: Distribuir piscina entre apostadores al Perro de ESTA ronda

                -- Calcular total apostado al Perro en esta ronda (convertido a USD)
                SELECT COALESCE(SUM(
                    CASE WHEN currency = 'VES' THEN bet_amount / v_exchange_rate ELSE bet_amount END
                ), 0) INTO v_total_perro_usd
                FROM bets
                WHERE round_id = NEW.id AND animal_number = v_dog_number;

                -- Total de la piscina en USD
                v_total_pool_usd := v_active_pool.pool_usd + (v_active_pool.pool_ves / v_exchange_rate);

                -- Distribuir si hay apuestas al perro en esta ronda
                IF v_total_perro_usd > 0 AND v_total_pool_usd > 0 THEN
                    FOR v_perro_bet IN
                        SELECT
                            b.user_id,
                            b.bet_amount,
                            b.currency,
                            CASE WHEN b.currency = 'VES'
                                THEN b.bet_amount / v_exchange_rate
                                ELSE b.bet_amount
                            END AS bet_usd
                        FROM bets b
                        WHERE b.round_id = NEW.id AND b.animal_number = v_dog_number
                    LOOP
                        -- Calcular proporci├│n del pool
                        v_pool_share := (v_perro_bet.bet_usd / v_total_perro_usd) * v_total_pool_usd;

                        -- Acreditar pool share en moneda original del apostador
                        IF v_perro_bet.currency = 'VES' THEN
                            UPDATE profiles
                            SET balance_ves = COALESCE(balance_ves, 0) + ROUND(v_pool_share * v_exchange_rate, 2),
                                updated_at = NOW()
                            WHERE id = v_perro_bet.user_id;
                        ELSE
                            UPDATE profiles
                            SET balance = COALESCE(balance, 0) + ROUND(v_pool_share, 2),
                                updated_at = NOW()
                            WHERE id = v_perro_bet.user_id;
                        END IF;

                        -- Registrar ganador Dogblete
                        INSERT INTO dogblete_winners (
                            pool_id, user_id, round_id, bet_amount, currency,
                            normal_payout, pool_share_amount, pool_share_currency, total_payout
                        ) VALUES (
                            v_active_pool.id,
                            v_perro_bet.user_id,
                            NEW.id,
                            v_perro_bet.bet_amount,
                            v_perro_bet.currency,
                            v_perro_bet.bet_amount * v_dogblette_multiplier,
                            ROUND(v_pool_share, 2),
                            v_perro_bet.currency,
                            (v_perro_bet.bet_amount * v_dogblette_multiplier) + ROUND(v_pool_share, 2)
                        );
                    END LOOP;
                END IF;

                -- Marcar piscina como distribuida
                UPDATE dogblete_pools
                SET status = 'distributed', updated_at = NOW()
                WHERE id = v_active_pool.id;

                -- Crear nueva piscina activa
                INSERT INTO dogblete_pools (pool_usd, pool_ves, status, last_reset_at, last_reset_reason, last_dogblete_round_id)
                VALUES (0, 0, 'active', NOW(), 'dogblete_win', NEW.id);

            ELSE
                -- Perro en ronda NORMAL: resetear piscina sin distribuir
                UPDATE dogblete_pools
                SET pool_usd = 0, pool_ves = 0, status = 'reset',
                    last_reset_at = NOW(), last_reset_reason = 'normal_perro_win',
                    last_dogblete_round_id = NEW.id, updated_at = NOW()
                WHERE status = 'active';

                -- Crear nueva piscina activa
                INSERT INTO dogblete_pools (pool_usd, pool_ves, status, last_reset_at)
                SELECT 0, 0, 'active', NOW()
                WHERE NOT EXISTS (SELECT 1 FROM dogblete_pools WHERE status = 'active');
            END IF;

        ELSE
            -- ============================================
            -- NO Sali├│ PERRO
            -- ============================================

            -- Si es Dogblete round: resetear piscina (sin ganador)
            IF v_is_dogblete_round AND v_active_pool IS NOT NULL THEN
                UPDATE dogblete_pools
                SET pool_usd = 0, pool_ves = 0, status = 'reset',
                    last_reset_at = NOW(), last_reset_reason = 'normal_perro_win',
                    last_dogblete_round_id = NEW.id, updated_at = NOW()
                WHERE id = v_active_pool.id;

                -- Crear nueva piscina activa
                INSERT INTO dogblete_pools (pool_usd, pool_ves, status, last_reset_at)
                VALUES (0, 0, 'active', NOW());
            END IF;
        END IF;

        -- Actualizar ronda con resultado
        NEW.status := 'finished';
        NEW.winning_number := v_winning_number;
        NEW.winning_animal := v_winning_animal;
        NEW.total_payouts := v_total_payouts;
        NEW.house_profit := v_house_profit;
        NEW.updated_at := NOW();
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."auto_finish_game_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_and_finish_round"() RETURNS json
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE v_current_round RECORD; v_result json; v_lock_obtained BOOLEAN;
BEGIN
  v_lock_obtained := pg_try_advisory_lock(1);
  IF NOT v_lock_obtained THEN RETURN json_build_object('status', 'locked'); END IF;
  BEGIN
    SELECT * INTO v_current_round FROM game_rounds WHERE status = 'active' ORDER BY round_number DESC LIMIT 1 FOR UPDATE SKIP LOCKED;
    IF v_current_round IS NOT NULL AND v_current_round.end_time IS NOT NULL AND v_current_round.end_time <= NOW() THEN
      UPDATE game_rounds SET updated_at = NOW() WHERE id = v_current_round.id;
      v_result := json_build_object('status', 'finished', 'round_id', v_current_round.id, 'round_number', v_current_round.round_number);
    ELSIF v_current_round IS NOT NULL THEN
      v_result := json_build_object('status', 'active', 'round_id', v_current_round.id, 'round_number', v_current_round.round_number, 'end_time', v_current_round.end_time);
    ELSE v_result := json_build_object('status', 'no_active_round'); END IF;
    PERFORM pg_advisory_unlock(1); RETURN v_result;
  EXCEPTION WHEN OTHERS THEN PERFORM pg_advisory_unlock(1); RAISE;
  END;
END;
$$;


ALTER FUNCTION "public"."check_and_finish_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cleanup_old_game_data"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  DELETE FROM winners WHERE created_at < NOW() - INTERVAL '7 days';
  DELETE FROM bets WHERE round_id IN (SELECT id FROM game_rounds WHERE status = 'finished' AND end_time < NOW() - INTERVAL '7 days');
  DELETE FROM round_bet_stats WHERE round_id IN (SELECT id FROM game_rounds WHERE status = 'finished' AND end_time < NOW() - INTERVAL '7 days');
  DELETE FROM game_rounds WHERE status = 'finished' AND end_time < NOW() - INTERVAL '7 days';
END;
$$;


ALTER FUNCTION "public"."cleanup_old_game_data"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."client_ip_text"() RETURNS "text"
    LANGUAGE "sql" STABLE
    AS $$
  SELECT COALESCE(
    current_setting('request.headers.x-forwarded-for', true),
    current_setting('request.headers.x-real-ip', true),
    ''
  );
$$;


ALTER FUNCTION "public"."client_ip_text"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."close_shift"("p_shift_id" "uuid", "p_closing_float" numeric, "p_notes" "text" DEFAULT NULL::"text") RETURNS TABLE("success" boolean, "shift_id" "uuid", "expected_cash" numeric, "closing_float" numeric, "variance" numeric, "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_shift          shifts%ROWTYPE;
  v_recharges      numeric(18,2) := 0;
  v_withdrawals    numeric(18,2) := 0;
  v_payouts        numeric(18,2) := 0;
  v_expected       numeric(18,2);
  v_variance       numeric(18,2);
  v_staff          staff%ROWTYPE;
BEGIN
  SELECT * INTO v_shift FROM shifts WHERE id = p_shift_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::numeric, 'Turno no encontrado'::text;
    RETURN;
  END IF;

  IF v_shift.status <> 'open' THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::numeric, 'El turno ya est´┐¢ cerrado'::text;
    RETURN;
  END IF;

  -- Solo el operador due´┐¢o o un admin cierra
  SELECT * INTO v_staff FROM staff WHERE id = auth.uid();
  IF v_staff.role = 'taquilla_operator' AND v_staff.id <> v_shift.staff_id THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::numeric, 'No autorizado'::text;
    RETURN;
  END IF;

  -- Sumar movimientos del turno
  SELECT
    COALESCE(SUM(amount) FILTER (WHERE type = 'recharge'), 0),
    COALESCE(SUM(amount) FILTER (WHERE type IN ('withdrawal','adjustment_out')), 0),
    COALESCE(SUM(amount) FILTER (WHERE type = 'payout'), 0)
  INTO v_recharges, v_withdrawals, v_payouts
  FROM cash_movements
  WHERE shift_id = p_shift_id AND type NOT IN ('opening_float', 'closing_float');

  v_expected := v_shift.opening_float + v_recharges - v_withdrawals - v_payouts;
  v_variance := p_closing_float - v_expected;

  UPDATE shifts
  SET closing_float = p_closing_float,
      expected_cash = v_expected,
      variance = v_variance,
      status = 'closed',
      closed_at = now(),
      closed_by = auth.uid(),
      notes = COALESCE(p_notes, notes)
  WHERE id = p_shift_id;

  -- Registrar float final como movimiento
  INSERT INTO cash_movements (shift_id, staff_id, location_id, type, amount, currency)
  VALUES (p_shift_id, v_shift.staff_id, v_shift.location_id, 'closing_float', p_closing_float, 'USD');

  RETURN QUERY SELECT true, p_shift_id, v_expected, p_closing_float, v_variance, 'Turno cerrado'::text;
END;
$$;


ALTER FUNCTION "public"."close_shift"("p_shift_id" "uuid", "p_closing_float" numeric, "p_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_next_game_round"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE v_next_round_number INTEGER; v_next_start_time TIMESTAMPTZ; v_next_end_time TIMESTAMPTZ;
BEGIN
  IF NEW.status = 'finished' AND (OLD.status IS NULL OR OLD.status != 'finished') THEN
    v_next_round_number := NEW.round_number + 1; v_next_start_time := NOW(); v_next_end_time := NOW() + INTERVAL '5 minutes';
    INSERT INTO game_rounds (round_number, status, start_time, end_time, created_at) VALUES (v_next_round_number, 'active', v_next_start_time, v_next_end_time, NOW());
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."create_next_game_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_staff_session"("p_staff_id" "uuid", "p_device_id" "uuid" DEFAULT NULL::"uuid", "p_ip_address" "inet" DEFAULT NULL::"inet", "p_user_agent" "text" DEFAULT NULL::"text") RETURNS TABLE("session_token" "uuid", "refresh_token" "uuid", "expires_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
declare
  v_session_id uuid;
  v_refresh    uuid;
  v_expires    timestamptz;
begin
  v_session_id := gen_random_uuid();
  v_refresh    := gen_random_uuid();
  v_expires    := now() + interval '8 hours';

  insert into public.staff_sessions (id, staff_id, device_id, refresh_token, ip_address, user_agent, expires_at)
  values (v_session_id, p_staff_id, p_device_id, v_refresh, p_ip_address, p_user_agent, v_expires);

  return query select v_session_id, v_refresh, v_expires;
end;
$$;


ALTER FUNCTION "public"."create_staff_session"("p_staff_id" "uuid", "p_device_id" "uuid", "p_ip_address" "inet", "p_user_agent" "text") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."staff" (
    "id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "first_name" "text" NOT NULL,
    "last_name" "text" NOT NULL,
    "role" "public"."staff_role" NOT NULL,
    "location_id" "uuid",
    "phone_number" "text",
    "is_active" boolean DEFAULT false NOT NULL,
    "mfa_enrolled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "mfa_secret" "text",
    "mfa_backup_codes" "jsonb"
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_staff"() RETURNS "public"."staff"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM staff WHERE id = auth.uid();
$$;


ALTER FUNCTION "public"."current_staff"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_staff_id"() RETURNS "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT id FROM staff WHERE id = auth.uid();
$$;


ALTER FUNCTION "public"."current_staff_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_staff_location"() RETURNS "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT location_id FROM staff WHERE id = auth.uid();
$$;


ALTER FUNCTION "public"."current_staff_location"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_staff_role"() RETURNS "public"."staff_role"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT role FROM staff WHERE id = auth.uid();
$$;


ALTER FUNCTION "public"."current_staff_role"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."emergency_cleanup"("p_keep_last_n_rounds" integer DEFAULT 100) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE v_result JSONB;
BEGIN
  LOOP
    v_result := public.archive_old_game_data(0, 100);
    EXIT WHEN (v_result->>'rounds_archived')::INTEGER = 0;
  END LOOP;
  RETURN jsonb_build_object('success', true, 'message', 'Limpieza completada');
END;
$$;


ALTER FUNCTION "public"."emergency_cleanup"("p_keep_last_n_rounds" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_audit_append_only"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs es append-only: UPDATE/DELETE no permitidos';
END;
$$;


ALTER FUNCTION "public"."enforce_audit_append_only"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_staff_location_consistency"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  IF NEW.role = 'taquilla_operator' AND NEW.location_id IS NULL THEN
    RAISE EXCEPTION 'taquilla_operator requiere location_id';
  END IF;
  IF NEW.role IN ('admin_super', 'admin_financial', 'admin_viewer') AND NEW.location_id IS NOT NULL THEN
    RAISE EXCEPTION 'roles admin no permiten location_id';
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."enforce_staff_location_consistency"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enroll_mfa"("p_staff_id" "uuid", "p_totp_secret" "text") RETURNS TABLE("backup_code" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'extensions'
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


ALTER FUNCTION "public"."enroll_mfa"("p_staff_id" "uuid", "p_totp_secret" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."finish_expired_rounds"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE v_count INTEGER := 0;
BEGIN
  UPDATE game_rounds SET updated_at = NOW() WHERE status = 'active' AND end_time IS NOT NULL AND end_time <= NOW();
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;


ALTER FUNCTION "public"."finish_expired_rounds"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_active_round"() RETURNS "uuid"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  active_round_id UUID;
BEGIN
  SELECT id INTO active_round_id FROM game_rounds WHERE status = 'active' ORDER BY created_at DESC LIMIT 1;
  RETURN active_round_id;
END;
$$;


ALTER FUNCTION "public"."get_active_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_archive_status"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE v_active_rounds INTEGER; v_archived_rounds INTEGER; v_last_archive RECORD;
BEGIN
  SELECT COUNT(*), MIN(start_time) INTO v_active_rounds FROM public.game_rounds;
  SELECT COUNT(*), MIN(start_time) INTO v_archived_rounds FROM public.game_rounds_archive;
  SELECT * INTO v_last_archive FROM public.archive_batches WHERE status = 'completed' ORDER BY completed_at DESC LIMIT 1;
  RETURN jsonb_build_object('active_data', jsonb_build_object('rounds', v_active_rounds), 'archived_data', jsonb_build_object('rounds', v_archived_rounds));
END;
$$;


ALTER FUNCTION "public"."get_archive_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_game_setting"("setting_key" "text") RETURNS numeric
    LANGUAGE "plpgsql" STABLE
    AS $$
DECLARE
  setting_value NUMERIC;
BEGIN
  SELECT value INTO setting_value
  FROM public.game_settings
  WHERE key = setting_key;
  RETURN COALESCE(setting_value, 0);
END;
$$;


ALTER FUNCTION "public"."get_game_setting"("setting_key" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_staff_login_data"("p_email" "text") RETURNS TABLE("staff_id" "uuid", "role" "public"."staff_role", "is_active" boolean, "password_hash" "text", "failed_attempts" integer, "locked_until" timestamp with time zone, "requires_reset" boolean)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    AS $$
begin
  return query
  select
    s.id,
    s.role,
    s.is_active,
    sc.password_hash,
    sc.failed_attempts,
    sc.locked_until,
    sc.requires_reset
  from public.staff s
  left join public.staff_credentials sc on sc.staff_id = s.id
  where s.email = p_email;
end;
$$;


ALTER FUNCTION "public"."get_staff_login_data"("p_email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_staff_session_data"("p_user_id" "uuid", "p_client_ip" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_staff     staff%ROWTYPE;
  v_location  locations%ROWTYPE;
  v_ip_valid  boolean := true;
  v_result    jsonb;
BEGIN
  SELECT * INTO v_staff FROM staff WHERE id = p_user_id AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('is_staff', false);
  END IF;

  -- IP allowlist solo para taquilla
  IF v_staff.role = 'taquilla_operator' AND v_staff.location_id IS NOT NULL THEN
    SELECT * INTO v_location FROM locations WHERE id = v_staff.location_id;
    IF v_location.allowed_ips <> '{}' AND p_client_ip IS NOT NULL THEN
      v_ip_valid := p_client_ip = ANY(v_location.allowed_ips);
    ELSIF v_location.allowed_ips <> '{}' AND p_client_ip IS NULL THEN
      v_ip_valid := false;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'is_staff', true,
    'staff_id', v_staff.id,
    'email', v_staff.email,
    'role', v_staff.role,
    'location_id', v_staff.location_id,
    'mfa_enrolled', v_staff.mfa_enrolled_at IS NOT NULL,
    'is_active', v_staff.is_active,
    'ip_valid', v_ip_valid,
    'first_name', v_staff.first_name,
    'last_name', v_staff.last_name
  );
END;
$$;


ALTER FUNCTION "public"."get_staff_session_data"("p_user_id" "uuid", "p_client_ip" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_balance"("user_uuid" "uuid") RETURNS numeric
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  user_balance DECIMAL(10, 2);
BEGIN
  SELECT balance INTO user_balance FROM public.profiles WHERE id = user_uuid;
  RETURN COALESCE(user_balance, 0.00);
END;
$$;


ALTER FUNCTION "public"."get_user_balance"("user_uuid" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_bets_for_round"("p_user_id" "uuid", "p_round_id" "uuid") RETURNS TABLE("id" "uuid", "animal_number" character varying, "animal_name" character varying, "bet_amount" numeric, "potential_win" numeric, "is_winner" boolean, "payout_amount" numeric, "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY SELECT b.id, b.animal_number, b.animal_name, b.bet_amount, b.potential_win, b.is_winner, b.payout_amount, b.created_at
  FROM public.bets b WHERE b.user_id = p_user_id AND b.round_id = p_round_id ORDER BY b.created_at DESC;
END;
$$;


ALTER FUNCTION "public"."get_user_bets_for_round"("p_user_id" "uuid", "p_round_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_user_bets_for_round"("p_user_id" "uuid", "p_round_id" "uuid") IS 'Obtiene las apuestas de un usuario en una ronda espec├¡fica';



CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  -- Si el usuario es staff (metadata is_staff = true), NO crear profile
  IF COALESCE((NEW.raw_user_meta_data->>'is_staff')::boolean, false) = true THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.profiles (
    id, email, first_name, last_name, phone_number,
    document_type, document_number, is_adult, created_at, updated_at
  ) VALUES (
    NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone_number', ''),
    COALESCE(NEW.raw_user_meta_data->>'document_type', ''),
    COALESCE(NEW.raw_user_meta_data->>'document_number', ''),
    COALESCE((NEW.raw_user_meta_data->>'is_adult')::boolean, false),
    NOW(), NOW()
  );
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT role IN ('admin_super','admin_financial','admin_viewer') FROM staff WHERE id = auth.uid();
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_disposable_email"("email_address" "text") RETURNS boolean
    LANGUAGE "plpgsql" IMMUTABLE
    AS $$
DECLARE
  domain TEXT;
  disposable_domains TEXT[] := ARRAY['tempmail.com','throwaway.email','10minutemail.com','guerrillamail.com','mailinator.com','yopmail.com','temp-mail.org','fakeinbox.com'];
BEGIN
  domain := LOWER(SPLIT_PART(email_address, '@', 2));
  RETURN domain = ANY(disposable_domains);
END;
$$;


ALTER FUNCTION "public"."is_disposable_email"("email_address" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."is_disposable_email"("email_address" "text") IS 'Verifica si un email pertenece a un servicio de correo desechable';



CREATE OR REPLACE FUNCTION "public"."list_active_staff_sessions"("p_staff_id" "uuid") RETURNS TABLE("session_id" "uuid", "device_id" "uuid", "device_label" "text", "last_seen_at" timestamp with time zone, "ip_address" "inet", "user_agent" "text", "expires_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'extensions'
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


ALTER FUNCTION "public"."list_active_staff_sessions"("p_staff_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_balance_transaction"("user_uuid" "uuid", "prev_balance" numeric, "new_bal" numeric, "trans_type" "text", "ref_id" "uuid" DEFAULT NULL::"uuid", "descr" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  transaction_id UUID;
  amount_changed DECIMAL(10, 2);
BEGIN
  amount_changed := new_bal - prev_balance;
  INSERT INTO public.balance_transactions (user_id, previous_balance, new_balance, amount, transaction_type, reference_id, description)
  VALUES (user_uuid, prev_balance, new_bal, amount_changed, trans_type, ref_id, descr)
  RETURNING id INTO transaction_id;
  RETURN transaction_id;
END;
$$;


ALTER FUNCTION "public"."log_balance_transaction"("user_uuid" "uuid", "prev_balance" numeric, "new_bal" numeric, "trans_type" "text", "ref_id" "uuid", "descr" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."open_shift"("p_staff_id" "uuid", "p_location_id" "uuid", "p_opening_float" numeric DEFAULT 0, "p_currency" "text" DEFAULT 'USD'::"text") RETURNS TABLE("success" boolean, "shift_id" "uuid", "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_staff     staff%ROWTYPE;
  v_location  locations%ROWTYPE;
  v_client_ip text;
  v_shift_id  uuid;
BEGIN
  SELECT * INTO v_staff FROM staff WHERE id = p_staff_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::uuid, 'Staff no encontrado'::text;
    RETURN;
  END IF;

  IF v_staff.role <> 'taquilla_operator' THEN
    RETURN QUERY SELECT false, NULL::uuid, 'Solo taquilla_operator puede abrir turno'::text;
    RETURN;
  END IF;

  IF v_staff.location_id IS NULL OR v_staff.location_id <> p_location_id THEN
    RETURN QUERY SELECT false, NULL::uuid, 'Sede no corresponde al operador'::text;
    RETURN;
  END IF;

  SELECT * INTO v_location FROM locations WHERE id = p_location_id;
  IF NOT FOUND OR NOT v_location.is_active THEN
    RETURN QUERY SELECT false, NULL::uuid, 'Sede inactiva'::text;
    RETURN;
  END IF;

  -- IP allowlist
  v_client_ip := split_part(client_ip_text(), ',', 1)::inet::text;
  v_client_ip := btrim(v_client_ip);
  IF v_location.allowed_ips <> '{}' AND NOT (v_client_ip = ANY(v_location.allowed_ips)) THEN
    RETURN QUERY SELECT false, NULL::uuid, 'IP no autorizada para esta sede'::text;
    RETURN;
  END IF;

  -- No puede tener otro turno abierto
  IF EXISTS (SELECT 1 FROM shifts WHERE staff_id = p_staff_id AND status = 'open') THEN
    RETURN QUERY SELECT false, NULL::uuid, 'Ya existe un turno abierto'::text;
    RETURN;
  END IF;

  INSERT INTO shifts (staff_id, location_id, opening_float)
  VALUES (p_staff_id, p_location_id, p_opening_float)
  RETURNING id INTO v_shift_id;

  -- Registrar float inicial como movimiento
  INSERT INTO cash_movements (shift_id, staff_id, location_id, type, amount, currency)
  VALUES (v_shift_id, p_staff_id, p_location_id, 'opening_float', p_opening_float, p_currency);

  RETURN QUERY SELECT true, v_shift_id, 'Turno abierto'::text;
END;
$$;


ALTER FUNCTION "public"."open_shift"("p_staff_id" "uuid", "p_location_id" "uuid", "p_opening_float" numeric, "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."place_bet"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" character varying, "p_animal_name" character varying, "p_bet_amount" numeric, "p_currency" "text" DEFAULT 'USD'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_user_balance NUMERIC;
  v_round_status VARCHAR;
  v_min_bet NUMERIC;
  v_max_bet NUMERIC;
  v_max_total_bet NUMERIC;
  v_current_round_bets NUMERIC;
  v_potential_win NUMERIC;
  v_multiplier NUMERIC;
  v_dog_number VARCHAR;
  v_new_bet_id UUID;
  v_new_balance NUMERIC;
  v_existing_currency TEXT;
  v_exchange_rate NUMERIC;
  v_bet_in_usd NUMERIC;
  v_active_pool_id UUID;
BEGIN
  SELECT currency INTO v_existing_currency FROM bets WHERE user_id = p_user_id AND round_id = p_round_id LIMIT 1;
  IF v_existing_currency IS NOT NULL AND v_existing_currency != p_currency THEN
    RETURN jsonb_build_object('success', false, 'error', 'Ya tienes apuestas en ' || v_existing_currency || ' en esta ronda.');
  END IF;
  v_min_bet := public.get_game_setting('min_bet_amount');
  v_max_bet := public.get_game_setting('max_bet_amount');
  v_max_total_bet := public.get_game_setting('max_total_bet_per_round');
  v_dog_number := public.get_game_setting('dog_number')::VARCHAR;
  IF p_animal_number = v_dog_number THEN v_multiplier := public.get_game_setting('dogblette_multiplier');
  ELSE v_multiplier := public.get_game_setting('win_multiplier'); END IF;
  v_potential_win := p_bet_amount * v_multiplier;
  SELECT rate_usd_to_ves INTO v_exchange_rate FROM public.exchange_rates ORDER BY fetched_at DESC LIMIT 1;
  IF v_exchange_rate IS NULL OR v_exchange_rate <= 0 THEN v_exchange_rate := 36.5; END IF;
  IF p_currency = 'VES' THEN v_bet_in_usd := p_bet_amount / v_exchange_rate; ELSE v_bet_in_usd := p_bet_amount; END IF;
  IF v_bet_in_usd < v_min_bet THEN RETURN jsonb_build_object('success', false, 'error', format('Monto m´┐¢nimo: %s USD', v_min_bet)); END IF;
  IF v_bet_in_usd > v_max_bet THEN RETURN jsonb_build_object('success', false, 'error', format('Monto m´┐¢ximo: %s USD', v_max_bet)); END IF;
  IF p_currency = 'VES' THEN SELECT balance_ves INTO v_user_balance FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  ELSE SELECT balance INTO v_user_balance FROM public.profiles WHERE id = p_user_id FOR UPDATE; END IF;
  IF v_user_balance IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Usuario no encontrado'); END IF;
  IF v_user_balance < p_bet_amount THEN RETURN jsonb_build_object('success', false, 'error', format('Saldo insuficiente. Tu saldo es %s %s', v_user_balance, p_currency)); END IF;
  SELECT status INTO v_round_status FROM public.game_rounds WHERE id = p_round_id;
  IF v_round_status IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Ronda no encontrada'); END IF;
  IF v_round_status != 'active' THEN RETURN jsonb_build_object('success', false, 'error', 'Apuestas cerradas'); END IF;
  SELECT COALESCE(SUM(bet_amount), 0) INTO v_current_round_bets FROM public.bets WHERE user_id = p_user_id AND round_id = p_round_id;
  IF (v_current_round_bets + p_bet_amount) > (v_max_total_bet * v_exchange_rate) THEN
    RETURN jsonb_build_object('success', false, 'error', format('Excedes el l´┐¢mite por ronda. Ya apostaste %s %s', v_current_round_bets, p_currency));
  END IF;
  INSERT INTO public.bets (round_id, user_id, animal_number, animal_name, bet_amount, potential_win, currency, is_winner, payout_amount, created_at)
  VALUES (p_round_id, p_user_id, p_animal_number, p_animal_name, p_bet_amount, v_potential_win, p_currency, false, 0, NOW())
  RETURNING id INTO v_new_bet_id;
  v_new_balance := v_user_balance - p_bet_amount;
  IF p_currency = 'VES' THEN UPDATE public.profiles SET balance_ves = v_new_balance, updated_at = NOW() WHERE id = p_user_id;
  ELSE UPDATE public.profiles SET balance = v_new_balance, updated_at = NOW() WHERE id = p_user_id; END IF;
  INSERT INTO public.balance_transactions (user_id, previous_balance, new_balance, amount, transaction_type, reference_id, description, created_at)
  VALUES (p_user_id, v_user_balance, v_new_balance, -p_bet_amount, 'bet', v_new_bet_id, format('Apuesta al %s (%s)', p_animal_name, p_animal_number), NOW());
  INSERT INTO public.round_bet_stats (round_id, animal_number, total_bets, bet_count, updated_at)
  VALUES (p_round_id, p_animal_number, p_bet_amount, 1, NOW())
  ON CONFLICT (round_id, animal_number) DO UPDATE SET total_bets = round_bet_stats.total_bets + EXCLUDED.total_bets, bet_count = round_bet_stats.bet_count + 1, updated_at = NOW();
  UPDATE public.game_rounds SET total_bets_amount = COALESCE(total_bets_amount, 0) + p_bet_amount, updated_at = NOW() WHERE id = p_round_id;
  IF p_animal_number = v_dog_number THEN
    INSERT INTO dogblete_pools (pool_usd, pool_ves, status, last_reset_at) SELECT 0, 0, 'active', NOW() WHERE NOT EXISTS (SELECT 1 FROM dogblete_pools WHERE status = 'active');
    IF p_currency = 'VES' THEN UPDATE dogblete_pools SET pool_ves = pool_ves + p_bet_amount, updated_at = NOW() WHERE status = 'active';
    ELSE UPDATE dogblete_pools SET pool_usd = pool_usd + p_bet_amount, updated_at = NOW() WHERE status = 'active'; END IF;
    SELECT id INTO v_active_pool_id FROM dogblete_pools WHERE status = 'active' LIMIT 1;
    INSERT INTO dogblete_pool_transactions (pool_id, bet_id, amount_usd, amount_ves, exchange_rate)
    VALUES (v_active_pool_id, v_new_bet_id, CASE WHEN p_currency = 'USD' THEN p_bet_amount ELSE 0 END, CASE WHEN p_currency = 'VES' THEN p_bet_amount ELSE 0 END, v_exchange_rate);
  END IF;
  RETURN jsonb_build_object('success', true, 'bet_id', v_new_bet_id, 'new_balance', v_new_balance, 'potential_win', v_potential_win, 'currency', p_currency, 'message', format('Apuesta de %s al %s exitosa', p_bet_amount, p_animal_name));
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', format('Error: %s', SQLERRM));
END;
$$;


ALTER FUNCTION "public"."place_bet"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" character varying, "p_animal_name" character varying, "p_bet_amount" numeric, "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."place_bet_taquilla"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" "text", "p_animal_name" "text", "p_bet_amount" numeric, "p_currency" "text" DEFAULT 'USD'::"text", "p_shift_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("success" boolean, "bet_id" "uuid", "new_balance" numeric, "potential_win" numeric, "currency" "text", "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_staff       staff%ROWTYPE;
  v_shift       shifts%ROWTYPE;
  v_round       game_rounds%ROWTYPE;
  v_balance     numeric(18,2);
  v_prev        numeric(18,2);
  v_multiplier  numeric;
  v_potential   numeric(18,2);
  v_bet_id      uuid;
  v_use_shift   uuid;
BEGIN
  SELECT * INTO v_staff FROM staff WHERE id = auth.uid();
  IF NOT FOUND OR v_staff.role <> 'taquilla_operator' OR NOT v_staff.is_active THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'No autorizado'::text;
    RETURN;
  END IF;

  -- no-self-dealing: cliente no es staff
  IF EXISTS (SELECT 1 FROM staff WHERE id = p_user_id) THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'No se puede apostar a favor de staff'::text;
    RETURN;
  END IF;

  -- Turno abierto del operador
  SELECT * INTO v_shift FROM shifts
  WHERE staff_id = v_staff.id AND status = 'open'
  ORDER BY opened_at DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'No hay turno abierto'::text;
    RETURN;
  END IF;
  v_use_shift := COALESCE(p_shift_id, v_shift.id);
  IF v_use_shift <> v_shift.id THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'Shift inv´┐¢lido'::text;
    RETURN;
  END IF;

  -- Ronda abierta (reloj servidor, bloqueo)
  SELECT * INTO v_round FROM game_rounds WHERE id = p_round_id FOR UPDATE;
  IF NOT FOUND OR v_round.status <> 'open' THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'La ronda no est´┐¢ abierta'::text;
    RETURN;
  END IF;

  SELECT value INTO v_multiplier FROM game_settings WHERE key = 'win_multiplier';
  IF v_multiplier IS NULL THEN v_multiplier := 50; END IF;
  v_potential := p_bet_amount * v_multiplier;

  -- Saldo + d´┐¢bito at´┐¢mico
  IF p_currency = 'VES' THEN
    SELECT balance_ves INTO v_prev FROM profiles WHERE id = p_user_id FOR UPDATE;
    IF COALESCE(v_prev,0) < p_bet_amount THEN
      RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'Saldo insuficiente'::text;
      RETURN;
    END IF;
    v_balance := v_prev - p_bet_amount;
    UPDATE profiles SET balance_ves = v_balance WHERE id = p_user_id;
  ELSE
    SELECT balance INTO v_prev FROM profiles WHERE id = p_user_id FOR UPDATE;
    IF COALESCE(v_prev,0) < p_bet_amount THEN
      RETURN QUERY SELECT false, NULL::uuid, NULL::numeric, NULL::numeric, NULL::text, 'Saldo insuficiente'::text;
      RETURN;
    END IF;
    v_balance := v_prev - p_bet_amount;
    UPDATE profiles SET balance = v_balance WHERE id = p_user_id;
  END IF;

  INSERT INTO bets (
    round_id, user_id, animal_number, animal_name, bet_amount, potential_win, currency,
    origin, location_id, placed_by_staff_id, placed_for_user_id, shift_id
  )
  VALUES (
    p_round_id, p_user_id, p_animal_number, p_animal_name, p_bet_amount, v_potential, p_currency,
    'taquilla', v_staff.location_id, v_staff.id, p_user_id, v_use_shift
  )
  RETURNING id INTO v_bet_id;

  RETURN QUERY SELECT true, v_bet_id, v_balance, v_potential, p_currency, 'Apuesta de taquilla realizada'::text;
END;
$$;


ALTER FUNCTION "public"."place_bet_taquilla"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" "text", "p_animal_name" "text", "p_bet_amount" numeric, "p_currency" "text", "p_shift_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."place_multiple_bets"("p_user_id" "uuid", "p_round_id" "uuid", "p_bets" "jsonb", "p_currency" "text" DEFAULT 'USD'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_balance NUMERIC;
  v_total_bet NUMERIC := 0;
  v_bet_item JSONB;
  v_bet_ids TEXT[] := '{}';
  v_new_id UUID;
  v_multiplier INTEGER;
  v_potential_win NUMERIC;
  v_count INTEGER := 0;
  v_existing_currency TEXT;
  v_exchange_rate NUMERIC;
  v_dog_number VARCHAR;
  v_active_pool_id UUID;
BEGIN
  SELECT currency INTO v_existing_currency FROM bets WHERE user_id = p_user_id AND round_id = p_round_id LIMIT 1;
  IF v_existing_currency IS NOT NULL AND v_existing_currency != p_currency THEN
    RETURN jsonb_build_object('success', false, 'error', 'Moneda mixta no permitida en la misma ronda');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Usuario no encontrado'); END IF;
  IF NOT EXISTS (SELECT 1 FROM game_rounds WHERE id = p_round_id AND (status = 'active' OR status = 'betting')) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Ronda no activa'); END IF;
  IF jsonb_array_length(p_bets) = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Selecciona al menos un animal'); END IF;
  SELECT rate_usd_to_ves INTO v_exchange_rate FROM public.exchange_rates ORDER BY fetched_at DESC LIMIT 1;
  IF v_exchange_rate IS NULL OR v_exchange_rate <= 0 THEN v_exchange_rate := 36.5; END IF;
  v_dog_number := public.get_game_setting('dog_number')::VARCHAR;
  IF p_currency = 'VES' THEN SELECT balance_ves INTO v_balance FROM profiles WHERE id = p_user_id FOR UPDATE;
  ELSE SELECT balance INTO v_balance FROM profiles WHERE id = p_user_id FOR UPDATE; END IF;
  FOR v_bet_item IN SELECT * FROM jsonb_array_elements(p_bets) LOOP
    v_total_bet := v_total_bet + ((v_bet_item->>'betAmount')::NUMERIC); v_count := v_count + 1; END LOOP;
  IF v_balance < v_total_bet THEN RETURN jsonb_build_object('success', false, 'error', 'Saldo insuficiente'); END IF;
  FOR v_bet_item IN SELECT * FROM jsonb_array_elements(p_bets) LOOP
    IF (v_bet_item->>'animalNumber') = '27' THEN v_multiplier := 100; ELSE v_multiplier := 50; END IF;
    v_potential_win := ((v_bet_item->>'betAmount')::NUMERIC) * v_multiplier;
    INSERT INTO bets (round_id, user_id, animal_number, animal_name, bet_amount, potential_win, currency, created_at, updated_at)
    VALUES (p_round_id, p_user_id, v_bet_item->>'animalNumber', v_bet_item->>'animalName', (v_bet_item->>'betAmount')::NUMERIC, v_potential_win, p_currency, NOW(), NOW())
    RETURNING id INTO v_new_id;
    v_bet_ids := array_append(v_bet_ids, v_new_id::TEXT);
    IF (v_bet_item->>'animalNumber') = v_dog_number THEN
      INSERT INTO dogblete_pools (pool_usd, pool_ves, status, last_reset_at) SELECT 0, 0, 'active', NOW() WHERE NOT EXISTS (SELECT 1 FROM dogblete_pools WHERE status = 'active');
      IF p_currency = 'VES' THEN UPDATE dogblete_pools SET pool_ves = pool_ves + ((v_bet_item->>'betAmount')::NUMERIC), updated_at = NOW() WHERE status = 'active';
      ELSE UPDATE dogblete_pools SET pool_usd = pool_usd + ((v_bet_item->>'betAmount')::NUMERIC), updated_at = NOW() WHERE status = 'active'; END IF;
      SELECT id INTO v_active_pool_id FROM dogblete_pools WHERE status = 'active' LIMIT 1;
      INSERT INTO dogblete_pool_transactions (pool_id, bet_id, amount_usd, amount_ves, exchange_rate)
      VALUES (v_active_pool_id, v_new_id, CASE WHEN p_currency = 'USD' THEN ((v_bet_item->>'betAmount')::NUMERIC) ELSE 0 END, CASE WHEN p_currency = 'VES' THEN ((v_bet_item->>'betAmount')::NUMERIC) ELSE 0 END, v_exchange_rate);
    END IF;
  END LOOP;
  IF p_currency = 'VES' THEN UPDATE profiles SET balance_ves = balance_ves - v_total_bet, updated_at = NOW() WHERE id = p_user_id;
  ELSE UPDATE profiles SET balance = balance - v_total_bet, updated_at = NOW() WHERE id = p_user_id; END IF;
  RETURN jsonb_build_object('success', true, 'bet_ids', to_jsonb(v_bet_ids), 'new_balance', v_balance - v_total_bet, 'total_bet_amount', v_total_bet, 'bets_count', v_count, 'currency', p_currency, 'message', 'Apuestas m´┐¢ltiples exitosas');
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', format('Error: %s', SQLERRM));
END;
$$;


ALTER FUNCTION "public"."place_multiple_bets"("p_user_id" "uuid", "p_round_id" "uuid", "p_bets" "jsonb", "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."process_round_winners"("p_round_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_winning_number VARCHAR;
  v_prev_number VARCHAR;
  v_next_number VARCHAR;
  v_win_multiplier NUMERIC;
  v_dogblette_multiplier NUMERIC;
  v_approx_multiplier NUMERIC;
  v_dog_number VARCHAR;
  v_total_payouts NUMERIC := 0;
  v_winners_count INT := 0;
  v_approx_winners_count INT := 0;
  bet_record RECORD;
  v_payout NUMERIC;
  v_is_winner BOOLEAN;
  v_is_approx BOOLEAN;
  v_win_type TEXT;
  v_user_balance NUMERIC;
  v_new_balance NUMERIC;
BEGIN
  SELECT winning_number INTO v_winning_number FROM public.game_rounds WHERE id = p_round_id;
  IF v_winning_number IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Sin n´┐¢mero ganador'); END IF;
  v_win_multiplier := public.get_game_setting('win_multiplier');
  v_dogblette_multiplier := public.get_game_setting('dogblette_multiplier');
  v_approx_multiplier := public.get_game_setting('approximation_multiplier');
  v_dog_number := public.get_game_setting('dog_number')::VARCHAR;
  IF v_winning_number = '00' THEN v_prev_number := NULL; v_next_number := '01';
  ELSIF v_winning_number = '79' THEN v_prev_number := '78'; v_next_number := NULL;
  ELSE v_prev_number := LPAD((v_winning_number::INT - 1)::TEXT, 2, '0'); v_next_number := LPAD((v_winning_number::INT + 1)::TEXT, 2, '0'); END IF;
  FOR bet_record IN SELECT b.*, p.balance as user_balance FROM public.bets b JOIN public.profiles p ON p.id = b.user_id WHERE b.round_id = p_round_id LOOP
    v_is_winner := false; v_is_approx := false; v_payout := 0; v_win_type := NULL;
    IF bet_record.animal_number = v_winning_number THEN
      v_is_winner := true;
      IF v_winning_number = v_dog_number THEN v_payout := bet_record.bet_amount * v_dogblette_multiplier; v_win_type := 'dogblette';
      ELSE v_payout := bet_record.bet_amount * v_win_multiplier; v_win_type := 'win'; END IF;
      v_winners_count := v_winners_count + 1;
    ELSIF bet_record.animal_number = v_prev_number OR bet_record.animal_number = v_next_number THEN
      v_is_approx := true; v_payout := bet_record.bet_amount * v_approx_multiplier; v_win_type := 'approximation';
      v_approx_winners_count := v_approx_winners_count + 1;
    END IF;
    UPDATE public.bets SET is_winner = (v_is_winner OR v_is_approx), payout_amount = v_payout, updated_at = NOW() WHERE id = bet_record.id;
    IF v_payout > 0 THEN
      SELECT balance INTO v_user_balance FROM public.profiles WHERE id = bet_record.user_id FOR UPDATE;
      v_new_balance := v_user_balance + v_payout;
      UPDATE public.profiles SET balance = v_new_balance, updated_at = NOW() WHERE id = bet_record.user_id;
      INSERT INTO public.balance_transactions (user_id, previous_balance, new_balance, amount, transaction_type, reference_id, description, created_at)
      VALUES (bet_record.user_id, v_user_balance, v_new_balance, v_payout, v_win_type, bet_record.id,
        format('Premio %s - %s (%s)', CASE v_win_type WHEN 'dogblette' THEN 'Dogblette (100x)' WHEN 'win' THEN 'Acierto (50x)' WHEN 'approximation' THEN 'Aproximaci´┐¢n (5x)' END, bet_record.animal_name, bet_record.animal_number), NOW());
      v_total_payouts := v_total_payouts + v_payout;
    END IF;
  END LOOP;
  UPDATE public.game_rounds SET total_payouts = v_total_payouts, house_profit = COALESCE(total_bets_amount, 0) - v_total_payouts, updated_at = NOW() WHERE id = p_round_id;
  RETURN jsonb_build_object('success', true, 'winning_number', v_winning_number, 'winners_count', v_winners_count, 'approx_winners_count', v_approx_winners_count, 'total_payouts', v_total_payouts);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', format('Error: %s', SQLERRM));
END;
$$;


ALTER FUNCTION "public"."process_round_winners"("p_round_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."process_round_winners"("p_round_id" "uuid") IS 'Procesa los ganadores de una ronda: paga aciertos, dogblette y aproximaciones';



CREATE OR REPLACE FUNCTION "public"."record_staff_login_attempt"("p_staff_id" "uuid", "p_success" boolean) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
begin
  if p_success then
    update public.staff_credentials
    set failed_attempts = 0,
        locked_until = null,
        updated_at = now()
    where staff_id = p_staff_id;
  else
    update public.staff_credentials
    set failed_attempts = failed_attempts + 1,
        locked_until = case
          when failed_attempts + 1 >= 5 then now() + interval '15 minutes'
          else locked_until
        end,
        updated_at = now()
    where staff_id = p_staff_id;
  end if;
end;
$$;


ALTER FUNCTION "public"."record_staff_login_attempt"("p_staff_id" "uuid", "p_success" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."refresh_staff_session"("p_current_refresh_token" "uuid") RETURNS TABLE("session_token" "uuid", "refresh_token" "uuid", "expires_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
declare
  v_session  public.staff_sessions%rowtype;
  v_new_session_id uuid;
  v_new_refresh    uuid;
  v_expires        timestamptz;
begin
  -- Buscar sesi├│n por refresh_token
  select * into v_session
  from public.staff_sessions
  where refresh_token = p_current_refresh_token
    and revoked_at is null
    and expires_at > now();

  if not found then
    return;
  end if;

  -- Revocar sesi├│n actual
  update public.staff_sessions
  set revoked_at = now()
  where id = v_session.id;

  -- Crear nueva sesi├│n
  v_new_session_id := gen_random_uuid();
  v_new_refresh    := gen_random_uuid();
  v_expires        := now() + interval '8 hours';

  insert into public.staff_sessions (id, staff_id, device_id, refresh_token, ip_address, user_agent, expires_at, rotated_from)
  values (v_new_session_id, v_session.staff_id, v_session.device_id, v_new_refresh, v_session.ip_address, v_session.user_agent, v_expires, v_session.id);

  return query select v_new_session_id, v_new_refresh, v_expires;
end;
$$;


ALTER FUNCTION "public"."refresh_staff_session"("p_current_refresh_token" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reset_staff_password"("p_target_staff_id" "uuid", "p_new_password_hash" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'extensions'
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


ALTER FUNCTION "public"."reset_staff_password"("p_target_staff_id" "uuid", "p_new_password_hash" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revoke_staff_session"("p_session_token" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
begin
  update public.staff_sessions
  set revoked_at = now()
  where id = p_session_token and revoked_at is null;
end;
$$;


ALTER FUNCTION "public"."revoke_staff_session"("p_session_token" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_archived_rounds"("p_start_date" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_end_date" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_round_number" integer DEFAULT NULL::integer, "p_limit" integer DEFAULT 100, "p_offset" integer DEFAULT 0) RETURNS TABLE("id" "uuid", "round_number" integer, "start_time" timestamp with time zone, "end_time" timestamp with time zone, "winning_number" character varying, "winning_animal" character varying, "total_bets_amount" numeric, "total_payouts" numeric, "house_profit" numeric, "bets_count" integer, "winners_count" integer, "archived_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY SELECT gra.id, gra.round_number, gra.start_time, gra.end_time, gra.winning_number, gra.winning_animal, gra.total_bets_amount, gra.total_payouts, gra.house_profit, gra.original_bets_count, gra.original_winners_count, gra.archived_at
  FROM public.game_rounds_archive gra WHERE (p_start_date IS NULL OR gra.start_time >= p_start_date) AND (p_end_date IS NULL OR gra.start_time <= p_end_date) AND (p_round_number IS NULL OR gra.round_number = p_round_number)
  ORDER BY gra.start_time DESC LIMIT p_limit OFFSET p_offset;
END;
$$;


ALTER FUNCTION "public"."search_archived_rounds"("p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_round_number" integer, "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."search_archived_rounds"("p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_round_number" integer, "p_limit" integer, "p_offset" integer) IS 'Busca rondas en el archivo hist├│rico por fecha o n├║mero de ronda';



CREATE OR REPLACE FUNCTION "public"."search_user_archived_bets"("p_user_id" "uuid", "p_start_date" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_end_date" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_only_winners" boolean DEFAULT false, "p_limit" integer DEFAULT 100, "p_offset" integer DEFAULT 0) RETURNS TABLE("id" "uuid", "round_number" integer, "animal_number" character varying, "animal_name" character varying, "bet_amount" numeric, "is_winner" boolean, "payout_amount" numeric, "winning_number" character varying, "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY SELECT ba.id, ba.round_number, ba.animal_number, ba.animal_name, ba.bet_amount, ba.is_winner, ba.payout_amount, ba.winning_number, ba.created_at
  FROM public.bets_archive ba WHERE ba.user_id = p_user_id AND (p_start_date IS NULL OR ba.created_at >= p_start_date) AND (p_end_date IS NULL OR ba.created_at <= p_end_date) AND (NOT p_only_winners OR ba.is_winner = true)
  ORDER BY ba.created_at DESC LIMIT p_limit OFFSET p_offset;
END;
$$;


ALTER FUNCTION "public"."search_user_archived_bets"("p_user_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_only_winners" boolean, "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."search_user_archived_bets"("p_user_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_only_winners" boolean, "p_limit" integer, "p_offset" integer) IS 'Busca apuestas archivadas de un usuario espec├¡fico';



CREATE OR REPLACE FUNCTION "public"."staff_login_audit"("p_staff_id" "uuid", "p_success" boolean, "p_ip" "text" DEFAULT NULL::"text", "p_reason" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  INSERT INTO audit_logs (actor_type, actor_id, action, target_type, target_id, ip, hash, prev_hash)
  VALUES (
    'staff',
    p_staff_id,
    CASE WHEN p_success THEN 'staff_login_success' ELSE 'staff_login_failed' END,
    'staff',
    p_staff_id::text,
    p_ip::inet,
    '',
    ''
  );
END;
$$;


ALTER FUNCTION "public"."staff_login_audit"("p_staff_id" "uuid", "p_success" boolean, "p_ip" "text", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."subtract_balance"("user_uuid" "uuid", "amount" numeric) RETURNS numeric
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN update_user_balance(user_uuid, amount, 'subtract');
END;
$$;


ALTER FUNCTION "public"."subtract_balance"("user_uuid" "uuid", "amount" numeric) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."taquilla_recharge"("p_user_id" "uuid", "p_amount" numeric, "p_shift_id" "uuid", "p_currency" "text" DEFAULT 'USD'::"text", "p_reason" "text" DEFAULT NULL::"text") RETURNS TABLE("success" boolean, "new_balance" numeric, "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_staff        staff%ROWTYPE;
  v_shift        shifts%ROWTYPE;
  v_balance      numeric(18,2);
  v_prev         numeric(18,2);
BEGIN
  SELECT * INTO v_staff FROM staff WHERE id = auth.uid();
  IF NOT FOUND OR v_staff.role <> 'taquilla_operator' OR NOT v_staff.is_active THEN
    RETURN QUERY SELECT false, NULL::numeric, 'No autorizado'::text;
    RETURN;
  END IF;

  SELECT * INTO v_shift FROM shifts WHERE id = p_shift_id FOR UPDATE;
  IF NOT FOUND OR v_shift.status <> 'open' OR v_shift.staff_id <> v_staff.id THEN
    RETURN QUERY SELECT false, NULL::numeric, 'Turno no v´┐¢lido'::text;
    RETURN;
  END IF;

  -- No-self-dealing: el cliente no debe ser staff
  IF EXISTS (SELECT 1 FROM staff WHERE id = p_user_id) THEN
    RETURN QUERY SELECT false, NULL::numeric, 'No se puede recargar a staff'::text;
    RETURN;
  END IF;

  IF p_amount <= 0 THEN
    RETURN QUERY SELECT false, NULL::numeric, 'Monto inv´┐¢lido'::text;
    RETURN;
  END IF;

  IF p_currency = 'VES' THEN
    SELECT balance_ves INTO v_prev FROM profiles WHERE id = p_user_id FOR UPDATE;
    v_balance := COALESCE(v_prev, 0) + p_amount;
    UPDATE profiles SET balance_ves = v_balance WHERE id = p_user_id;
  ELSE
    SELECT balance INTO v_prev FROM profiles WHERE id = p_user_id FOR UPDATE;
    v_balance := COALESCE(v_prev, 0) + p_amount;
    UPDATE profiles SET balance = v_balance WHERE id = p_user_id;
  END IF;

  INSERT INTO balance_transactions (user_id, previous_balance, new_balance, amount, transaction_type, description)
  VALUES (p_user_id, COALESCE(v_prev,0), v_balance, p_amount, 'recharge', COALESCE(p_reason, 'Recarga taquilla'));

  INSERT INTO cash_movements (shift_id, staff_id, location_id, type, amount, currency, user_id, balance_before, balance_after, reason)
  VALUES (p_shift_id, v_staff.id, v_shift.location_id, 'recharge', p_amount, p_currency, p_user_id, COALESCE(v_prev,0), v_balance, p_reason);

  RETURN QUERY SELECT true, v_balance, 'Recarga exitosa'::text;
END;
$$;


ALTER FUNCTION "public"."taquilla_recharge"("p_user_id" "uuid", "p_amount" numeric, "p_shift_id" "uuid", "p_currency" "text", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."track_balance_changes"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  IF OLD.balance IS DISTINCT FROM NEW.balance THEN
    PERFORM log_balance_transaction(
      NEW.id, OLD.balance, NEW.balance, 'manual_update', NULL, 'Balance actualizado'
    );
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."track_balance_changes"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trigger_create_next_round"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE v_new_round_id UUID;
BEGIN
  IF NEW.status = 'finished' AND OLD.status = 'active' THEN
    PERFORM pg_sleep(2);
    INSERT INTO game_rounds (start_time, status) VALUES (NOW(), 'active') RETURNING id INTO v_new_round_id;
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."trigger_create_next_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_daily_stats"("p_date" "date" DEFAULT CURRENT_DATE) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE v_stats RECORD;
BEGIN
  SELECT COUNT(DISTINCT gr.id) as total_rounds, COUNT(b.id) as total_bets_count, COALESCE(SUM(b.bet_amount), 0) as total_bets_amount,
    COALESCE(SUM(b.payout_amount), 0) as total_payouts, COALESCE(SUM(gr.house_profit), 0) as total_house_profit,
    COUNT(DISTINCT b.user_id) as unique_players, COALESCE(MAX(b.payout_amount), 0) as highest_payout
  INTO v_stats
  FROM public.game_rounds gr LEFT JOIN public.bets b ON b.round_id = gr.id
  WHERE DATE(gr.start_time) = p_date AND gr.status = 'finished';
  INSERT INTO public.daily_game_stats (date, total_rounds, total_bets_count, total_bets_amount, total_payouts, total_house_profit, unique_players, avg_bets_per_round, highest_payout, updated_at)
  VALUES (p_date, v_stats.total_rounds, v_stats.total_bets_count, v_stats.total_bets_amount, v_stats.total_payouts, v_stats.total_house_profit, v_stats.unique_players,
    CASE WHEN v_stats.total_rounds > 0 THEN v_stats.total_bets_count::NUMERIC / v_stats.total_rounds ELSE 0 END, v_stats.highest_payout, NOW())
  ON CONFLICT (date) DO UPDATE SET total_rounds = EXCLUDED.total_rounds, total_bets_count = EXCLUDED.total_bets_count, total_bets_amount = EXCLUDED.total_bets_amount,
    total_payouts = EXCLUDED.total_payouts, total_house_profit = EXCLUDED.total_house_profit, unique_players = EXCLUDED.unique_players,
    avg_bets_per_round = EXCLUDED.avg_bets_per_round, highest_payout = EXCLUDED.highest_payout, updated_at = NOW();
  RETURN jsonb_build_object('success', true, 'date', p_date, 'stats', row_to_json(v_stats));
END;
$$;


ALTER FUNCTION "public"."update_daily_stats"("p_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_dogblete_pool_on_bet"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE dog_number TEXT; active_pool_id UUID;
BEGIN
  SELECT value INTO dog_number FROM game_settings WHERE key = 'dog_number';
  IF NEW.animal_number = dog_number THEN
    SELECT id INTO active_pool_id FROM dogblete_pools WHERE status = 'active' LIMIT 1;
    IF active_pool_id IS NOT NULL THEN
      IF NEW.currency = 'VES' THEN UPDATE dogblete_pools SET pool_ves = pool_ves + NEW.bet_amount WHERE id = active_pool_id;
      ELSE UPDATE dogblete_pools SET pool_usd = pool_usd + NEW.bet_amount WHERE id = active_pool_id; END IF;
      INSERT INTO dogblete_pool_transactions (pool_id, bet_id, amount_usd, amount_ves)
      VALUES (active_pool_id, NEW.id, CASE WHEN NEW.currency = 'VES' THEN 0 ELSE NEW.bet_amount END, CASE WHEN NEW.currency = 'VES' THEN NEW.bet_amount ELSE 0 END);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_dogblete_pool_on_bet"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_user_balance"("user_uuid" "uuid", "amount" numeric, "operation" "text") RETURNS numeric
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  current_balance DECIMAL(10, 2);
  new_balance DECIMAL(10, 2);
BEGIN
  SELECT balance INTO current_balance FROM public.profiles WHERE id = user_uuid;
  IF current_balance IS NULL THEN RAISE EXCEPTION 'Usuario no encontrado'; END IF;
  IF operation = 'add' THEN new_balance := current_balance + amount;
  ELSIF operation = 'subtract' THEN
    new_balance := current_balance - amount;
    IF new_balance < 0 THEN RAISE EXCEPTION 'Saldo insuficiente'; END IF;
  ELSE RAISE EXCEPTION 'Operaci´┐¢n inv´┐¢lida'; END IF;
  UPDATE public.profiles SET balance = new_balance WHERE id = user_uuid;
  RETURN new_balance;
END;
$$;


ALTER FUNCTION "public"."update_user_balance"("user_uuid" "uuid", "amount" numeric, "operation" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_staff_session"("p_session_token" "uuid", "p_ip_address" "inet" DEFAULT NULL::"inet") RETURNS TABLE("staff_id" "uuid", "role" "public"."staff_role", "email" "text", "first_name" "text", "last_name" "text")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    AS $$
begin
  return query
  select s.id, s.role, s.email, s.first_name, s.last_name
  from public.staff_sessions ss
  join public.staff s on s.id = ss.staff_id
  where ss.id = p_session_token
    and ss.revoked_at is null
    and ss.expires_at > now()
    and s.is_active = true
    and (p_ip_address is null or ss.ip_address is null or ss.ip_address = p_ip_address);
end;
$$;


ALTER FUNCTION "public"."validate_staff_session"("p_session_token" "uuid", "p_ip_address" "inet") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."verify_audit_chain"("p_chain_id" bigint DEFAULT 1) RETURNS TABLE("ok" boolean, "broken_seq" bigint, "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_row        audit_logs%ROWTYPE;
  v_prev_hash  text := NULL;
  v_expected   text;
  v_payload    text;
BEGIN
  FOR v_row IN SELECT * FROM audit_logs WHERE chain_id = p_chain_id ORDER BY seq ASC LOOP
    IF v_row.prev_hash IS DISTINCT FROM v_prev_hash THEN
      RETURN QUERY SELECT false, v_row.seq, 'prev_hash mismatch'::text;
      RETURN;
    END IF;
    v_payload := COALESCE(v_prev_hash, '') || '|' || v_row.seq || '|' || v_row.action || '|' || v_row.target_type
      || '|' || COALESCE(v_row.target_id, '') || '|' || COALESCE(v_row.before::text, '')
      || '|' || COALESCE(v_row.after::text, '') || '|' || extract(epoch from v_row.created_at)::text;
    v_expected := encode(digest(v_payload, 'sha256'), 'hex');
    IF v_row.hash <> v_expected THEN
      RETURN QUERY SELECT false, v_row.seq, 'hash mismatch'::text;
      RETURN;
    END IF;
    v_prev_hash := v_row.hash;
  END LOOP;

  RETURN QUERY SELECT true, NULL::bigint, 'Chain v´┐¢lida'::text;
END;
$$;


ALTER FUNCTION "public"."verify_audit_chain"("p_chain_id" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."verify_mfa_code"("p_staff_id" "uuid", "p_code" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'extensions'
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

  -- TOTP path: 6 digits. Window ┬▒1 step.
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


ALTER FUNCTION "public"."verify_mfa_code"("p_staff_id" "uuid", "p_code" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."bets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "round_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "animal_number" character varying(2) NOT NULL,
    "animal_name" character varying(50) NOT NULL,
    "bet_amount" numeric(10,2) NOT NULL,
    "potential_win" numeric(10,2) NOT NULL,
    "is_winner" boolean DEFAULT false,
    "payout_amount" numeric(10,2) DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "currency" "text" DEFAULT 'USD'::"text",
    "origin" "public"."bet_origin" DEFAULT 'web'::"public"."bet_origin" NOT NULL,
    "location_id" "uuid",
    "placed_by_staff_id" "uuid",
    "placed_for_user_id" "uuid",
    "shift_id" "uuid",
    CONSTRAINT "bets_bet_amount_check" CHECK (("bet_amount" > (0)::numeric))
);


ALTER TABLE "public"."bets" OWNER TO "postgres";


COMMENT ON TABLE "public"."bets" IS 'Almacena todas las apuestas realizadas por los usuarios';



CREATE TABLE IF NOT EXISTS "public"."bets_archive" (
    "id" "uuid" NOT NULL,
    "round_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "animal_number" character varying(10) NOT NULL,
    "animal_name" character varying(100) NOT NULL,
    "bet_amount" numeric(10,2) NOT NULL,
    "potential_win" numeric(12,2) NOT NULL,
    "is_winner" boolean DEFAULT false,
    "payout_amount" numeric(12,2) DEFAULT 0,
    "created_at" timestamp with time zone NOT NULL,
    "updated_at" timestamp with time zone,
    "archived_at" timestamp with time zone DEFAULT "now"(),
    "archive_batch_id" "uuid" NOT NULL,
    "round_number" integer,
    "winning_number" character varying(10),
    "user_email" "text"
);


ALTER TABLE "public"."bets_archive" OWNER TO "postgres";


COMMENT ON TABLE "public"."bets_archive" IS 'Archivo hist├│rico de apuestas con datos desnormalizados';



CREATE OR REPLACE VIEW "public"."all_bets" WITH ("security_invoker"='on') AS
 SELECT "b"."id",
    "b"."round_id",
    "b"."user_id",
    ("b"."animal_number")::"text" AS "animal_number",
    "b"."animal_name",
    "b"."bet_amount",
    "b"."potential_win",
    "b"."is_winner",
    "b"."payout_amount",
    "b"."created_at",
    "b"."updated_at",
    "b"."currency",
    "b"."origin",
    "b"."location_id",
    "b"."placed_by_staff_id",
    "b"."placed_for_user_id",
    "b"."shift_id",
    'active'::"text" AS "data_source"
   FROM "public"."bets" "b"
UNION ALL
 SELECT "ba"."id",
    "ba"."round_id",
    "ba"."user_id",
    "ba"."animal_number",
    "ba"."animal_name",
    "ba"."bet_amount",
    "ba"."potential_win",
    "ba"."is_winner",
    "ba"."payout_amount",
    "ba"."created_at",
    "ba"."updated_at",
    'USD'::"text" AS "currency",
    'web'::"public"."bet_origin" AS "origin",
    NULL::"uuid" AS "location_id",
    NULL::"uuid" AS "placed_by_staff_id",
    NULL::"uuid" AS "placed_for_user_id",
    NULL::"uuid" AS "shift_id",
    'archived'::"text" AS "data_source"
   FROM "public"."bets_archive" "ba";


ALTER VIEW "public"."all_bets" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."game_rounds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "round_number" bigint NOT NULL,
    "start_time" timestamp with time zone DEFAULT "now"() NOT NULL,
    "end_time" timestamp with time zone,
    "winning_number" character varying(2),
    "winning_animal" character varying(50),
    "total_bets_amount" numeric(10,2) DEFAULT 0,
    "total_payouts" numeric(10,2) DEFAULT 0,
    "house_profit" numeric(10,2) DEFAULT 0,
    "status" character varying(20) DEFAULT 'active'::character varying,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "game_rounds_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['active'::character varying, 'finished'::character varying, 'cancelled'::character varying])::"text"[])))
);

ALTER TABLE ONLY "public"."game_rounds" REPLICA IDENTITY FULL;


ALTER TABLE "public"."game_rounds" OWNER TO "postgres";


COMMENT ON TABLE "public"."game_rounds" IS 'Almacena cada ronda de juego (cada 5 minutos)';



CREATE TABLE IF NOT EXISTS "public"."game_rounds_archive" (
    "id" "uuid" NOT NULL,
    "round_number" integer NOT NULL,
    "start_time" timestamp with time zone NOT NULL,
    "end_time" timestamp with time zone NOT NULL,
    "status" character varying(50) NOT NULL,
    "winning_number" character varying(10),
    "winning_animal" character varying(100),
    "total_bets_amount" numeric(12,2) DEFAULT 0,
    "total_payouts" numeric(12,2) DEFAULT 0,
    "house_profit" numeric(12,2) DEFAULT 0,
    "created_at" timestamp with time zone NOT NULL,
    "updated_at" timestamp with time zone,
    "archived_at" timestamp with time zone DEFAULT "now"(),
    "archive_batch_id" "uuid" NOT NULL,
    "original_bets_count" integer DEFAULT 0,
    "original_winners_count" integer DEFAULT 0
);


ALTER TABLE "public"."game_rounds_archive" OWNER TO "postgres";


COMMENT ON TABLE "public"."game_rounds_archive" IS 'Archivo hist├│rico de rondas de juego para auditor├¡a';



CREATE OR REPLACE VIEW "public"."all_game_rounds" WITH ("security_invoker"='on') AS
 SELECT "game_rounds"."id",
    "game_rounds"."round_number",
    "game_rounds"."start_time",
    "game_rounds"."end_time",
    "game_rounds"."status",
    "game_rounds"."winning_number",
    "game_rounds"."winning_animal",
    "game_rounds"."total_bets_amount",
    "game_rounds"."total_payouts",
    "game_rounds"."house_profit",
    "game_rounds"."created_at",
    'active'::"text" AS "data_source"
   FROM "public"."game_rounds"
UNION ALL
 SELECT "game_rounds_archive"."id",
    "game_rounds_archive"."round_number",
    "game_rounds_archive"."start_time",
    "game_rounds_archive"."end_time",
    "game_rounds_archive"."status",
    "game_rounds_archive"."winning_number",
    "game_rounds_archive"."winning_animal",
    "game_rounds_archive"."total_bets_amount",
    "game_rounds_archive"."total_payouts",
    "game_rounds_archive"."house_profit",
    "game_rounds_archive"."created_at",
    'archived'::"text" AS "data_source"
   FROM "public"."game_rounds_archive";


ALTER VIEW "public"."all_game_rounds" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."archive_batches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "started_at" timestamp with time zone DEFAULT "now"(),
    "completed_at" timestamp with time zone,
    "status" character varying(20) DEFAULT 'in_progress'::character varying,
    "rounds_archived" integer DEFAULT 0,
    "bets_archived" integer DEFAULT 0,
    "transactions_archived" integer DEFAULT 0,
    "date_range_start" timestamp with time zone,
    "date_range_end" timestamp with time zone,
    "error_message" "text",
    "created_by" "text" DEFAULT 'system'::"text"
);


ALTER TABLE "public"."archive_batches" OWNER TO "postgres";


COMMENT ON TABLE "public"."archive_batches" IS 'Control de lotes de archivado';



CREATE TABLE IF NOT EXISTS "public"."audit_logs" (
    "id" bigint NOT NULL,
    "chain_id" bigint DEFAULT 1 NOT NULL,
    "seq" bigint NOT NULL,
    "actor_type" "public"."actor_type" DEFAULT 'staff'::"public"."actor_type" NOT NULL,
    "actor_id" "uuid",
    "actor_role" "public"."staff_role",
    "action" "text" NOT NULL,
    "target_type" "text" NOT NULL,
    "target_id" "text",
    "before" "jsonb",
    "after" "jsonb",
    "ip" "inet",
    "user_agent" "text",
    "location_id" "uuid",
    "shift_id" "uuid",
    "prev_hash" "text",
    "hash" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."audit_logs" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."audit_logs_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."audit_logs_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."audit_logs_id_seq" OWNED BY "public"."audit_logs"."id";



CREATE TABLE IF NOT EXISTS "public"."auth_logs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "event_type" "text" NOT NULL,
    "user_id" "uuid",
    "email" "text",
    "ip_address" "text",
    "user_agent" "text",
    "success" boolean DEFAULT false,
    "error_message" "text",
    "metadata" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."auth_logs" OWNER TO "postgres";


COMMENT ON TABLE "public"."auth_logs" IS 'Registro de eventos de autenticaci├│n para auditor├¡a y seguridad';



CREATE TABLE IF NOT EXISTS "public"."balance_transactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "previous_balance" numeric(10,2) NOT NULL,
    "new_balance" numeric(10,2) NOT NULL,
    "amount" numeric(10,2) NOT NULL,
    "transaction_type" "text" NOT NULL,
    "reference_id" "uuid",
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."balance_transactions" OWNER TO "postgres";


COMMENT ON TABLE "public"."balance_transactions" IS 'Historial de todas las transacciones de saldo de usuarios';



COMMENT ON COLUMN "public"."balance_transactions"."transaction_type" IS 'Tipo: bet (apuesta), win (ganancia), deposit (dep├│sito), withdrawal (retiro), refund (reembolso)';



CREATE TABLE IF NOT EXISTS "public"."balance_transactions_archive" (
    "id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "previous_balance" numeric(12,2) NOT NULL,
    "new_balance" numeric(12,2) NOT NULL,
    "amount" numeric(12,2) NOT NULL,
    "transaction_type" character varying(50) NOT NULL,
    "reference_id" "uuid",
    "description" "text",
    "created_at" timestamp with time zone NOT NULL,
    "archived_at" timestamp with time zone DEFAULT "now"(),
    "archive_batch_id" "uuid" NOT NULL,
    "user_email" "text"
);


ALTER TABLE "public"."balance_transactions_archive" OWNER TO "postgres";


COMMENT ON TABLE "public"."balance_transactions_archive" IS 'Archivo de transacciones de balance';



CREATE TABLE IF NOT EXISTS "public"."cash_movements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "shift_id" "uuid" NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "type" "public"."cash_movement_type" NOT NULL,
    "amount" numeric(18,2) NOT NULL,
    "currency" "text" DEFAULT 'USD'::"text" NOT NULL,
    "user_id" "uuid",
    "balance_before" numeric(18,2),
    "balance_after" numeric(18,2),
    "reason" "text",
    "related_bet_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."cash_movements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."daily_game_stats" (
    "date" "date" NOT NULL,
    "total_rounds" integer DEFAULT 0,
    "total_bets_count" integer DEFAULT 0,
    "total_bets_amount" numeric(14,2) DEFAULT 0,
    "total_payouts" numeric(14,2) DEFAULT 0,
    "total_house_profit" numeric(14,2) DEFAULT 0,
    "unique_players" integer DEFAULT 0,
    "avg_bets_per_round" numeric(10,2) DEFAULT 0,
    "highest_payout" numeric(12,2) DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."daily_game_stats" OWNER TO "postgres";


COMMENT ON TABLE "public"."daily_game_stats" IS 'Estad├¡sticas agregadas por d├¡a para reportes r├ípidos';



CREATE TABLE IF NOT EXISTS "public"."dogblete_pool_transactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "pool_id" "uuid" NOT NULL,
    "bet_id" "uuid" NOT NULL,
    "amount_usd" numeric DEFAULT 0 NOT NULL,
    "amount_ves" numeric DEFAULT 0 NOT NULL,
    "exchange_rate" numeric,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."dogblete_pool_transactions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."dogblete_pools" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "pool_usd" numeric DEFAULT 0 NOT NULL,
    "pool_ves" numeric DEFAULT 0 NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "last_reset_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_reset_reason" "text",
    "last_dogblete_round_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone,
    CONSTRAINT "dogblete_pools_last_reset_reason_check" CHECK (("last_reset_reason" = ANY (ARRAY['dogblete_win'::"text", 'normal_perro_win'::"text", 'manual'::"text"]))),
    CONSTRAINT "dogblete_pools_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'distributed'::"text", 'reset'::"text"])))
);


ALTER TABLE "public"."dogblete_pools" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."dogblete_winners" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "pool_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "round_id" "uuid" NOT NULL,
    "bet_amount" numeric NOT NULL,
    "currency" "text" NOT NULL,
    "normal_payout" numeric NOT NULL,
    "pool_share_amount" numeric NOT NULL,
    "pool_share_currency" "text" NOT NULL,
    "total_payout" numeric NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "dogblete_winners_currency_check" CHECK (("currency" = ANY (ARRAY['USD'::"text", 'VES'::"text"]))),
    CONSTRAINT "dogblete_winners_pool_share_currency_check" CHECK (("pool_share_currency" = ANY (ARRAY['USD'::"text", 'VES'::"text"])))
);


ALTER TABLE "public"."dogblete_winners" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."exchange_rates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "source" "text" DEFAULT 'BCV'::"text" NOT NULL,
    "rate_usd_to_ves" numeric(12,4) NOT NULL,
    "fetched_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."exchange_rates" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."game_rounds_round_number_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."game_rounds_round_number_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."game_rounds_round_number_seq" OWNED BY "public"."game_rounds"."round_number";



CREATE TABLE IF NOT EXISTS "public"."game_settings" (
    "key" "text" NOT NULL,
    "value" numeric NOT NULL,
    "description" "text",
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."game_settings" OWNER TO "postgres";


COMMENT ON TABLE "public"."game_settings" IS 'Configuraciones del juego: l├¡mites de apuesta y multiplicadores';



CREATE TABLE IF NOT EXISTS "public"."locations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "code" "text",
    "allowed_ips" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "cash_tolerance" numeric(18,2) DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."locations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."payu_payments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "reference_code" "text" NOT NULL,
    "payu_order_id" "text",
    "amount_usd" numeric(10,2) NOT NULL,
    "currency" "text" DEFAULT 'USD'::"text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."payu_payments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "first_name" "text",
    "last_name" "text",
    "phone_number" "text",
    "document_type" "text",
    "document_number" "text",
    "username" "text",
    "avatar_url" "text",
    "is_online" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "balance" numeric(10,2) DEFAULT 0.00 NOT NULL,
    "is_adult" boolean DEFAULT false,
    "balance_ves" numeric(12,2) DEFAULT 0,
    "role" "text" DEFAULT 'user'::"text" NOT NULL,
    CONSTRAINT "check_balance_non_negative" CHECK (("balance" >= (0)::numeric)),
    CONSTRAINT "profiles_email_format_check" CHECK (("email" ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::"text")),
    CONSTRAINT "profiles_phone_format_check" CHECK ((("phone_number" ~ '^[0-9+\-() ]+$'::"text") AND ("length"("regexp_replace"("phone_number", '[^0-9]'::"text", ''::"text", 'g'::"text")) >= 10))),
    CONSTRAINT "valid_profile_role" CHECK (("role" = ANY (ARRAY['admin'::"text", 'user'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


COMMENT ON TABLE "public"."profiles" IS 'Perfiles de usuarios registrados en la plataforma';



COMMENT ON COLUMN "public"."profiles"."id" IS 'UUID del usuario (referencia a auth.users)';



COMMENT ON COLUMN "public"."profiles"."email" IS 'Correo electr├│nico del usuario';



COMMENT ON COLUMN "public"."profiles"."first_name" IS 'Nombres del usuario';



COMMENT ON COLUMN "public"."profiles"."last_name" IS 'Apellidos del usuario';



COMMENT ON COLUMN "public"."profiles"."phone_number" IS 'N├║mero de tel├®fono del usuario';



COMMENT ON COLUMN "public"."profiles"."document_type" IS 'Tipo de documento (CC, TI, CE, PP)';



COMMENT ON COLUMN "public"."profiles"."document_number" IS 'N├║mero de documento de identidad';



COMMENT ON COLUMN "public"."profiles"."balance" IS 'Saldo disponible del usuario para realizar apuestas (USD)';



COMMENT ON COLUMN "public"."profiles"."is_adult" IS 'Confirmaci├│n de que el usuario es mayor de 18 a├▒os';



CREATE TABLE IF NOT EXISTS "public"."round_bet_stats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "round_id" "uuid" NOT NULL,
    "animal_number" character varying(2) NOT NULL,
    "total_bets" numeric(10,2) DEFAULT 0,
    "bet_count" integer DEFAULT 0,
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."round_bet_stats" OWNER TO "postgres";


COMMENT ON TABLE "public"."round_bet_stats" IS 'Estad├¡sticas de apuestas por n├║mero en cada ronda';



CREATE TABLE IF NOT EXISTS "public"."shifts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "opened_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "closed_at" timestamp with time zone,
    "opening_float" numeric(18,2) DEFAULT 0 NOT NULL,
    "closing_float" numeric(18,2),
    "expected_cash" numeric(18,2),
    "variance" numeric(18,2),
    "status" "public"."shift_status" DEFAULT 'open'::"public"."shift_status" NOT NULL,
    "notes" "text",
    "closed_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "variance_review_pending" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."shifts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff_credentials" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "password_hash" "text" NOT NULL,
    "last_changed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "requires_reset" boolean DEFAULT false NOT NULL,
    "failed_attempts" integer DEFAULT 0 NOT NULL,
    "locked_until" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."staff_credentials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff_devices" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "device_token" "text" NOT NULL,
    "device_label" "text",
    "enrolled_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_seen_at" timestamp with time zone,
    "last_seen_ip" "inet",
    "revoked_at" timestamp with time zone
);


ALTER TABLE "public"."staff_devices" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff_password_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "password_hash" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."staff_password_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "device_id" "uuid",
    "refresh_token" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ip_address" "inet",
    "user_agent" "text",
    "last_activity_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "revoked_at" timestamp with time zone,
    "rotated_from" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."staff_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ticket_deliveries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "bet_id" "uuid" NOT NULL,
    "attempted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "channel_attempted" "text" NOT NULL,
    "delivery_status" "text" NOT NULL,
    "error_message" "text",
    "retry_count" integer DEFAULT 0 NOT NULL,
    "retried_by_staff_id" "uuid",
    "resolved_at" timestamp with time zone
);


ALTER TABLE "public"."ticket_deliveries" OWNER TO "postgres";


COMMENT ON TABLE "public"."ticket_deliveries" IS 'Cola de reintentos de entrega de tickets (WhatsApp/email)';



CREATE TABLE IF NOT EXISTS "public"."winners" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "round_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "bet_id" "uuid" NOT NULL,
    "animal_number" character varying(2) NOT NULL,
    "animal_name" character varying(50) NOT NULL,
    "bet_amount" numeric(10,2) NOT NULL,
    "win_amount" numeric(10,2) NOT NULL,
    "multiplier" numeric(5,2) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."winners" OWNER TO "postgres";


COMMENT ON TABLE "public"."winners" IS 'Registro de ganadores de cada ronda';



ALTER TABLE ONLY "public"."audit_logs" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."audit_logs_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."game_rounds" ALTER COLUMN "round_number" SET DEFAULT "nextval"('"public"."game_rounds_round_number_seq"'::"regclass");



ALTER TABLE ONLY "public"."archive_batches"
    ADD CONSTRAINT "archive_batches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."auth_logs"
    ADD CONSTRAINT "auth_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."balance_transactions_archive"
    ADD CONSTRAINT "balance_transactions_archive_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."balance_transactions"
    ADD CONSTRAINT "balance_transactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."bets_archive"
    ADD CONSTRAINT "bets_archive_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."cash_movements"
    ADD CONSTRAINT "cash_movements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."daily_game_stats"
    ADD CONSTRAINT "daily_game_stats_pkey" PRIMARY KEY ("date");



ALTER TABLE ONLY "public"."dogblete_pool_transactions"
    ADD CONSTRAINT "dogblete_pool_transactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."dogblete_pools"
    ADD CONSTRAINT "dogblete_pools_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."dogblete_winners"
    ADD CONSTRAINT "dogblete_winners_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."exchange_rates"
    ADD CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."game_rounds_archive"
    ADD CONSTRAINT "game_rounds_archive_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."game_rounds"
    ADD CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."game_rounds"
    ADD CONSTRAINT "game_rounds_round_number_key" UNIQUE ("round_number");



ALTER TABLE ONLY "public"."game_settings"
    ADD CONSTRAINT "game_settings_pkey" PRIMARY KEY ("key");



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "locations_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "locations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payu_payments"
    ADD CONSTRAINT "payu_payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payu_payments"
    ADD CONSTRAINT "payu_payments_reference_code_key" UNIQUE ("reference_code");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_document_number_key" UNIQUE ("document_number");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."round_bet_stats"
    ADD CONSTRAINT "round_bet_stats_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."round_bet_stats"
    ADD CONSTRAINT "round_bet_stats_round_animal_unique" UNIQUE ("round_id", "animal_number");



ALTER TABLE ONLY "public"."round_bet_stats"
    ADD CONSTRAINT "round_bet_stats_round_id_animal_number_key" UNIQUE ("round_id", "animal_number");



ALTER TABLE ONLY "public"."shifts"
    ADD CONSTRAINT "shifts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff_credentials"
    ADD CONSTRAINT "staff_credentials_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff_devices"
    ADD CONSTRAINT "staff_devices_device_token_key" UNIQUE ("device_token");



ALTER TABLE ONLY "public"."staff_devices"
    ADD CONSTRAINT "staff_devices_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."staff_password_history"
    ADD CONSTRAINT "staff_password_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff_sessions"
    ADD CONSTRAINT "staff_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ticket_deliveries"
    ADD CONSTRAINT "ticket_deliveries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff_credentials"
    ADD CONSTRAINT "uq_staff_credentials_staff" UNIQUE ("staff_id");



ALTER TABLE ONLY "public"."staff_password_history"
    ADD CONSTRAINT "uq_staff_password_history" UNIQUE ("staff_id", "password_hash");



ALTER TABLE ONLY "public"."winners"
    ADD CONSTRAINT "winners_pkey" PRIMARY KEY ("id");



CREATE INDEX "audit_logs_action_idx" ON "public"."audit_logs" USING "btree" ("action");



CREATE INDEX "audit_logs_actor_id_idx" ON "public"."audit_logs" USING "btree" ("actor_id");



CREATE UNIQUE INDEX "audit_logs_chain_seq_unique" ON "public"."audit_logs" USING "btree" ("chain_id", "seq");



CREATE INDEX "audit_logs_created_at_idx" ON "public"."audit_logs" USING "btree" ("created_at" DESC);



CREATE INDEX "audit_logs_location_id_idx" ON "public"."audit_logs" USING "btree" ("location_id");



CREATE INDEX "audit_logs_target_idx" ON "public"."audit_logs" USING "btree" ("target_type", "target_id");



CREATE INDEX "bets_location_id_idx" ON "public"."bets" USING "btree" ("location_id");



CREATE INDEX "bets_origin_idx" ON "public"."bets" USING "btree" ("origin");



CREATE INDEX "bets_placed_by_staff_id_idx" ON "public"."bets" USING "btree" ("placed_by_staff_id");



CREATE INDEX "bets_placed_for_user_id_idx" ON "public"."bets" USING "btree" ("placed_for_user_id");



CREATE INDEX "cash_movements_created_at_idx" ON "public"."cash_movements" USING "btree" ("created_at" DESC);



CREATE INDEX "cash_movements_location_id_idx" ON "public"."cash_movements" USING "btree" ("location_id");



CREATE INDEX "cash_movements_shift_id_idx" ON "public"."cash_movements" USING "btree" ("shift_id");



CREATE INDEX "cash_movements_staff_id_idx" ON "public"."cash_movements" USING "btree" ("staff_id");



CREATE INDEX "cash_movements_type_idx" ON "public"."cash_movements" USING "btree" ("type");



CREATE INDEX "cash_movements_user_id_idx" ON "public"."cash_movements" USING "btree" ("user_id");



CREATE INDEX "idx_auth_logs_created_at" ON "public"."auth_logs" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_auth_logs_email" ON "public"."auth_logs" USING "btree" ("email");



CREATE INDEX "idx_auth_logs_event_type" ON "public"."auth_logs" USING "btree" ("event_type");



CREATE INDEX "idx_auth_logs_user_id" ON "public"."auth_logs" USING "btree" ("user_id");



CREATE INDEX "idx_balance_transactions_created_at" ON "public"."balance_transactions" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_balance_transactions_type" ON "public"."balance_transactions" USING "btree" ("transaction_type");



CREATE INDEX "idx_balance_transactions_user" ON "public"."balance_transactions" USING "btree" ("user_id");



CREATE INDEX "idx_balance_transactions_user_id" ON "public"."balance_transactions" USING "btree" ("user_id");



CREATE INDEX "idx_balance_tx_archive_date" ON "public"."balance_transactions_archive" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_balance_tx_archive_user" ON "public"."balance_transactions_archive" USING "btree" ("user_id");



CREATE INDEX "idx_balance_tx_created" ON "public"."balance_transactions" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_balance_tx_type" ON "public"."balance_transactions" USING "btree" ("transaction_type");



CREATE INDEX "idx_balance_tx_user" ON "public"."balance_transactions" USING "btree" ("user_id");



CREATE INDEX "idx_bets_archive_date" ON "public"."bets_archive" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_bets_archive_round" ON "public"."bets_archive" USING "btree" ("round_id");



CREATE INDEX "idx_bets_archive_user" ON "public"."bets_archive" USING "btree" ("user_id");



CREATE INDEX "idx_bets_archive_winners" ON "public"."bets_archive" USING "btree" ("is_winner") WHERE ("is_winner" = true);



CREATE INDEX "idx_bets_created" ON "public"."bets" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_bets_created_at" ON "public"."bets" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_bets_created_at_location_id" ON "public"."bets" USING "btree" ("created_at", "location_id");



CREATE INDEX "idx_bets_placed_by_staff_id_created_at" ON "public"."bets" USING "btree" ("placed_by_staff_id", "created_at");



CREATE INDEX "idx_bets_round" ON "public"."bets" USING "btree" ("round_id");



CREATE INDEX "idx_bets_round_animal" ON "public"."bets" USING "btree" ("round_id", "animal_number");



CREATE INDEX "idx_bets_round_id" ON "public"."bets" USING "btree" ("round_id");



CREATE INDEX "idx_bets_round_id_animal_number" ON "public"."bets" USING "btree" ("round_id", "animal_number");



CREATE INDEX "idx_bets_user" ON "public"."bets" USING "btree" ("user_id");



CREATE INDEX "idx_bets_user_id" ON "public"."bets" USING "btree" ("user_id");



CREATE INDEX "idx_bets_user_round" ON "public"."bets" USING "btree" ("user_id", "round_id");



CREATE INDEX "idx_cash_movements_shift_id_type" ON "public"."cash_movements" USING "btree" ("shift_id", "type");



CREATE UNIQUE INDEX "idx_dogblete_pools_active" ON "public"."dogblete_pools" USING "btree" ("status") WHERE ("status" = 'active'::"text");



CREATE INDEX "idx_exchange_rates_fetched_at" ON "public"."exchange_rates" USING "btree" ("fetched_at" DESC);



CREATE INDEX "idx_game_rounds_archive_batch" ON "public"."game_rounds_archive" USING "btree" ("archive_batch_id");



CREATE INDEX "idx_game_rounds_archive_date" ON "public"."game_rounds_archive" USING "btree" ("start_time" DESC);



CREATE INDEX "idx_game_rounds_archive_round_number" ON "public"."game_rounds_archive" USING "btree" ("round_number");



CREATE INDEX "idx_game_rounds_created_at" ON "public"."game_rounds" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_game_rounds_round_number" ON "public"."game_rounds" USING "btree" ("round_number" DESC);



CREATE INDEX "idx_game_rounds_status" ON "public"."game_rounds" USING "btree" ("status");



CREATE INDEX "idx_payu_payments_ref" ON "public"."payu_payments" USING "btree" ("reference_code");



CREATE INDEX "idx_payu_payments_reference" ON "public"."payu_payments" USING "btree" ("reference_code");



CREATE INDEX "idx_payu_payments_status" ON "public"."payu_payments" USING "btree" ("status");



CREATE INDEX "idx_payu_payments_user" ON "public"."payu_payments" USING "btree" ("user_id");



CREATE INDEX "idx_profiles_balance" ON "public"."profiles" USING "btree" ("balance");



CREATE INDEX "idx_profiles_document" ON "public"."profiles" USING "btree" ("document_number");



CREATE INDEX "idx_profiles_document_number" ON "public"."profiles" USING "btree" ("document_number");



CREATE UNIQUE INDEX "idx_profiles_document_number_unique" ON "public"."profiles" USING "btree" ("document_number") WHERE (("document_number" IS NOT NULL) AND ("document_number" <> ''::"text"));



CREATE INDEX "idx_profiles_email" ON "public"."profiles" USING "btree" ("email");



CREATE INDEX "idx_profiles_role" ON "public"."profiles" USING "btree" ("role");



CREATE INDEX "idx_profiles_username" ON "public"."profiles" USING "btree" ("username");



CREATE INDEX "idx_round_bet_stats_round" ON "public"."round_bet_stats" USING "btree" ("round_id");



CREATE INDEX "idx_round_bet_stats_round_id" ON "public"."round_bet_stats" USING "btree" ("round_id");



CREATE INDEX "idx_shifts_status_opened_at" ON "public"."shifts" USING "btree" ("status", "opened_at");



CREATE INDEX "idx_staff_history_recent" ON "public"."staff_password_history" USING "btree" ("staff_id", "created_at" DESC);



CREATE INDEX "idx_staff_sessions_active" ON "public"."staff_sessions" USING "btree" ("staff_id") WHERE ("revoked_at" IS NULL);



CREATE INDEX "idx_staff_sessions_expires" ON "public"."staff_sessions" USING "btree" ("expires_at") WHERE ("revoked_at" IS NULL);



CREATE UNIQUE INDEX "idx_staff_sessions_refresh" ON "public"."staff_sessions" USING "btree" ("refresh_token");



CREATE INDEX "idx_winners_created_at" ON "public"."winners" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_winners_round_id" ON "public"."winners" USING "btree" ("round_id");



CREATE INDEX "idx_winners_user_id" ON "public"."winners" USING "btree" ("user_id");



CREATE INDEX "locations_is_active_idx" ON "public"."locations" USING "btree" ("is_active");



CREATE INDEX "shifts_location_id_idx" ON "public"."shifts" USING "btree" ("location_id");



CREATE UNIQUE INDEX "shifts_one_open_per_staff" ON "public"."shifts" USING "btree" ("staff_id") WHERE ("status" = 'open'::"public"."shift_status");



CREATE INDEX "shifts_opened_at_idx" ON "public"."shifts" USING "btree" ("opened_at" DESC);



CREATE INDEX "shifts_staff_id_idx" ON "public"."shifts" USING "btree" ("staff_id");



CREATE INDEX "shifts_status_idx" ON "public"."shifts" USING "btree" ("status");



CREATE INDEX "staff_devices_device_token_idx" ON "public"."staff_devices" USING "btree" ("device_token");



CREATE INDEX "staff_devices_staff_id_idx" ON "public"."staff_devices" USING "btree" ("staff_id");



CREATE UNIQUE INDEX "staff_email_unique" ON "public"."staff" USING "btree" ("email");



CREATE INDEX "staff_location_id_idx" ON "public"."staff" USING "btree" ("location_id");



CREATE INDEX "staff_role_idx" ON "public"."staff" USING "btree" ("role");



CREATE OR REPLACE TRIGGER "audit_logs_no_delete" BEFORE DELETE ON "public"."audit_logs" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_audit_append_only"();



CREATE OR REPLACE TRIGGER "audit_logs_no_update" BEFORE UPDATE ON "public"."audit_logs" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_audit_append_only"();



CREATE OR REPLACE TRIGGER "auto_finish_game_round" AFTER UPDATE OF "status" ON "public"."game_rounds" FOR EACH ROW WHEN ((("new"."status")::"text" = 'finished'::"text")) EXECUTE FUNCTION "public"."create_next_game_round"();



CREATE OR REPLACE TRIGGER "handle_bets_updated_at" BEFORE UPDATE ON "public"."bets" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "handle_daily_game_stats_updated_at" BEFORE UPDATE ON "public"."daily_game_stats" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "handle_dogblete_pools_updated_at" BEFORE UPDATE ON "public"."dogblete_pools" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "handle_game_rounds_updated_at" BEFORE UPDATE ON "public"."game_rounds" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "handle_game_settings_updated_at" BEFORE UPDATE ON "public"."game_settings" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "handle_payu_payments_updated_at" BEFORE UPDATE ON "public"."payu_payments" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "handle_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "locations_updated_at" BEFORE UPDATE ON "public"."locations" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "on_balance_change" AFTER UPDATE OF "balance" ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."track_balance_changes"();



CREATE OR REPLACE TRIGGER "on_profile_updated" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "shifts_updated_at" BEFORE UPDATE ON "public"."shifts" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "staff_location_check" BEFORE INSERT OR UPDATE OF "role", "location_id" ON "public"."staff" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_staff_location_consistency"();



CREATE OR REPLACE TRIGGER "staff_updated_at" BEFORE UPDATE ON "public"."staff" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "track_balance_changes_trigger" AFTER UPDATE OF "balance" ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."track_balance_changes"();



CREATE OR REPLACE TRIGGER "trigger_auto_finish_game_round" BEFORE UPDATE ON "public"."game_rounds" FOR EACH ROW EXECUTE FUNCTION "public"."auto_finish_game_round"();



CREATE OR REPLACE TRIGGER "trigger_create_next_round" AFTER UPDATE ON "public"."game_rounds" FOR EACH ROW EXECUTE FUNCTION "public"."create_next_game_round"();



CREATE OR REPLACE TRIGGER "trigger_update_dogblete_pool" AFTER INSERT ON "public"."bets" FOR EACH ROW EXECUTE FUNCTION "public"."update_dogblete_pool_on_bet"();



CREATE OR REPLACE TRIGGER "update_bets_updated_at" BEFORE UPDATE ON "public"."bets" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_game_rounds_updated_at" BEFORE UPDATE ON "public"."game_rounds" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_round_bet_stats_updated_at" BEFORE UPDATE ON "public"."round_bet_stats" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."balance_transactions"
    ADD CONSTRAINT "balance_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_placed_by_staff_id_fkey" FOREIGN KEY ("placed_by_staff_id") REFERENCES "public"."staff"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_placed_for_user_id_fkey" FOREIGN KEY ("placed_for_user_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."game_rounds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."bets"
    ADD CONSTRAINT "bets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."cash_movements"
    ADD CONSTRAINT "cash_movements_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."cash_movements"
    ADD CONSTRAINT "cash_movements_related_bet_id_fkey" FOREIGN KEY ("related_bet_id") REFERENCES "public"."bets"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."cash_movements"
    ADD CONSTRAINT "cash_movements_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."cash_movements"
    ADD CONSTRAINT "cash_movements_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."cash_movements"
    ADD CONSTRAINT "cash_movements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."dogblete_pool_transactions"
    ADD CONSTRAINT "dogblete_pool_transactions_bet_id_fkey" FOREIGN KEY ("bet_id") REFERENCES "public"."bets"("id");



ALTER TABLE ONLY "public"."dogblete_pool_transactions"
    ADD CONSTRAINT "dogblete_pool_transactions_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES "public"."dogblete_pools"("id");



ALTER TABLE ONLY "public"."dogblete_pools"
    ADD CONSTRAINT "dogblete_pools_last_dogblete_round_id_fkey" FOREIGN KEY ("last_dogblete_round_id") REFERENCES "public"."game_rounds"("id");



ALTER TABLE ONLY "public"."dogblete_winners"
    ADD CONSTRAINT "dogblete_winners_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES "public"."dogblete_pools"("id");



ALTER TABLE ONLY "public"."dogblete_winners"
    ADD CONSTRAINT "dogblete_winners_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."game_rounds"("id");



ALTER TABLE ONLY "public"."dogblete_winners"
    ADD CONSTRAINT "dogblete_winners_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."payu_payments"
    ADD CONSTRAINT "payu_payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."round_bet_stats"
    ADD CONSTRAINT "round_bet_stats_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."game_rounds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."shifts"
    ADD CONSTRAINT "shifts_closed_by_fkey" FOREIGN KEY ("closed_by") REFERENCES "public"."staff"("id");



ALTER TABLE ONLY "public"."shifts"
    ADD CONSTRAINT "shifts_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."shifts"
    ADD CONSTRAINT "shifts_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id");



ALTER TABLE ONLY "public"."staff_credentials"
    ADD CONSTRAINT "staff_credentials_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff_devices"
    ADD CONSTRAINT "staff_devices_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."staff_password_history"
    ADD CONSTRAINT "staff_password_history_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff_sessions"
    ADD CONSTRAINT "staff_sessions_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "public"."staff_devices"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."staff_sessions"
    ADD CONSTRAINT "staff_sessions_rotated_from_fkey" FOREIGN KEY ("rotated_from") REFERENCES "public"."staff_sessions"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."staff_sessions"
    ADD CONSTRAINT "staff_sessions_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ticket_deliveries"
    ADD CONSTRAINT "ticket_deliveries_bet_id_fkey" FOREIGN KEY ("bet_id") REFERENCES "public"."bets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ticket_deliveries"
    ADD CONSTRAINT "ticket_deliveries_retried_by_staff_id_fkey" FOREIGN KEY ("retried_by_staff_id") REFERENCES "public"."staff"("id");



ALTER TABLE ONLY "public"."winners"
    ADD CONSTRAINT "winners_bet_id_fkey" FOREIGN KEY ("bet_id") REFERENCES "public"."bets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."winners"
    ADD CONSTRAINT "winners_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."game_rounds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."winners"
    ADD CONSTRAINT "winners_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Allow authenticated users to insert their own profile" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Allow insert during signup" ON "public"."profiles" FOR INSERT TO "anon" WITH CHECK (true);



CREATE POLICY "Anyone can read exchange rates" ON "public"."exchange_rates" FOR SELECT USING (true);



CREATE POLICY "Anyone can read game settings" ON "public"."game_settings" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can view daily stats" ON "public"."daily_game_stats" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Public read dogblete_pools" ON "public"."dogblete_pools" FOR SELECT USING (true);



CREATE POLICY "Public read own dogblete_winners" ON "public"."dogblete_winners" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Service role can insert exchange rates" ON "public"."exchange_rates" FOR INSERT WITH CHECK (true);



CREATE POLICY "Service role can manage auth logs" ON "public"."auth_logs" TO "service_role" USING (true) WITH CHECK (true);



CREATE POLICY "Service role manage dogblete_pool_transactions" ON "public"."dogblete_pool_transactions" USING (("auth"."role"() = 'service_role'::"text")) WITH CHECK (("auth"."role"() = 'service_role'::"text"));



CREATE POLICY "Service role manage dogblete_pools" ON "public"."dogblete_pools" USING (("auth"."role"() = 'service_role'::"text")) WITH CHECK (("auth"."role"() = 'service_role'::"text"));



CREATE POLICY "Service role manage dogblete_winners" ON "public"."dogblete_winners" USING (("auth"."role"() = 'service_role'::"text")) WITH CHECK (("auth"."role"() = 'service_role'::"text"));



CREATE POLICY "System can insert balance transactions" ON "public"."balance_transactions" FOR INSERT WITH CHECK (true);



CREATE POLICY "System can insert bets" ON "public"."bets" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Users can view their own archived bets" ON "public"."bets_archive" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own archived transactions" ON "public"."balance_transactions_archive" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own balance transactions" ON "public"."balance_transactions" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own bets" ON "public"."bets" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "id"));



ALTER TABLE "public"."archive_batches" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."audit_logs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "audit_logs_insert" ON "public"."audit_logs" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "audit_logs_select" ON "public"."audit_logs" FOR SELECT TO "authenticated" USING ("public"."is_admin"());



ALTER TABLE "public"."auth_logs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."balance_transactions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."balance_transactions_archive" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "balance_transactions_select" ON "public"."balance_transactions" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "public"."is_admin"()));



ALTER TABLE "public"."bets" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "bets_admin_all" ON "public"."bets" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."bets_archive" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "bets_insert_own" ON "public"."bets" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "bets_insert_own_web" ON "public"."bets" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND ("origin" = 'web'::"public"."bet_origin")));



CREATE POLICY "bets_select_own" ON "public"."bets" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "bets_select_own_or_admin" ON "public"."bets" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR ("placed_for_user_id" = "auth"."uid"()) OR "public"."is_admin"() OR (("public"."current_staff_role"() = 'taquilla_operator'::"public"."staff_role") AND ("location_id" = "public"."current_staff_location"()))));



CREATE POLICY "bets_update_system" ON "public"."bets" FOR UPDATE USING (true);



ALTER TABLE "public"."cash_movements" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "cash_movements_select" ON "public"."cash_movements" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR ("staff_id" = "auth"."uid"()) OR ("location_id" = "public"."current_staff_location"())));



ALTER TABLE "public"."daily_game_stats" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."dogblete_pool_transactions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."dogblete_pools" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "dogblete_pools_select" ON "public"."dogblete_pools" FOR SELECT TO "authenticated", "anon" USING (true);



ALTER TABLE "public"."dogblete_winners" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "dogblete_winners_select" ON "public"."dogblete_winners" FOR SELECT TO "authenticated", "anon" USING (true);



ALTER TABLE "public"."exchange_rates" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "exchange_rates_select" ON "public"."exchange_rates" FOR SELECT TO "authenticated", "anon" USING (true);



ALTER TABLE "public"."game_rounds" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."game_rounds_archive" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "game_rounds_insert_policy" ON "public"."game_rounds" FOR INSERT WITH CHECK (true);



CREATE POLICY "game_rounds_select" ON "public"."game_rounds" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "game_rounds_select_policy" ON "public"."game_rounds" FOR SELECT USING (true);



CREATE POLICY "game_rounds_update_policy" ON "public"."game_rounds" FOR UPDATE USING (true);



ALTER TABLE "public"."game_settings" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "game_settings_select" ON "public"."game_settings" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."locations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "locations_admin_manage" ON "public"."locations" TO "authenticated" USING (("public"."current_staff_role"() = 'admin_super'::"public"."staff_role")) WITH CHECK (("public"."current_staff_role"() = 'admin_super'::"public"."staff_role"));



CREATE POLICY "locations_select" ON "public"."locations" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR ("id" = "public"."current_staff_location"())));



ALTER TABLE "public"."payu_payments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "payu_payments_insert_service" ON "public"."payu_payments" FOR INSERT WITH CHECK (true);



CREATE POLICY "payu_payments_select" ON "public"."payu_payments" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "public"."is_admin"()));



CREATE POLICY "payu_payments_select_own" ON "public"."payu_payments" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "payu_payments_update_service" ON "public"."payu_payments" FOR UPDATE USING (true);



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_admin_all" ON "public"."profiles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "profiles_select_own" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = "auth"."uid"()) OR "public"."is_admin"()));



CREATE POLICY "profiles_update_own" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



ALTER TABLE "public"."round_bet_stats" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "round_bet_stats_insert_policy" ON "public"."round_bet_stats" FOR INSERT WITH CHECK (true);



CREATE POLICY "round_bet_stats_select_policy" ON "public"."round_bet_stats" FOR SELECT USING (true);



CREATE POLICY "round_bet_stats_update_policy" ON "public"."round_bet_stats" FOR UPDATE USING (true);



ALTER TABLE "public"."shifts" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "shifts_select" ON "public"."shifts" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR ("staff_id" = "auth"."uid"()) OR ("location_id" = "public"."current_staff_location"())));



CREATE POLICY "shifts_update_own" ON "public"."shifts" FOR UPDATE TO "authenticated" USING ((("staff_id" = "auth"."uid"()) OR "public"."is_admin"())) WITH CHECK ((("staff_id" = "auth"."uid"()) OR "public"."is_admin"()));



ALTER TABLE "public"."staff" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff_admin_super_manage" ON "public"."staff" TO "authenticated" USING (("public"."current_staff_role"() = 'admin_super'::"public"."staff_role")) WITH CHECK (("public"."current_staff_role"() = 'admin_super'::"public"."staff_role"));



ALTER TABLE "public"."staff_credentials" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff_credentials_no_access" ON "public"."staff_credentials" AS RESTRICTIVE USING (false);



ALTER TABLE "public"."staff_devices" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff_devices_insert_own" ON "public"."staff_devices" FOR INSERT TO "authenticated" WITH CHECK (("staff_id" = "auth"."uid"()));



CREATE POLICY "staff_devices_revoke_own" ON "public"."staff_devices" FOR UPDATE TO "authenticated" USING ((("staff_id" = "auth"."uid"()) OR "public"."is_admin"())) WITH CHECK ((("staff_id" = "auth"."uid"()) OR "public"."is_admin"()));



CREATE POLICY "staff_devices_select" ON "public"."staff_devices" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR ("staff_id" = "auth"."uid"())));



ALTER TABLE "public"."staff_password_history" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff_password_history_no_access" ON "public"."staff_password_history" AS RESTRICTIVE USING (false);



CREATE POLICY "staff_select" ON "public"."staff" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR ("id" = "auth"."uid"())));



ALTER TABLE "public"."staff_sessions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff_sessions_no_access" ON "public"."staff_sessions" AS RESTRICTIVE USING (false);



ALTER TABLE "public"."winners" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "winners_insert_policy" ON "public"."winners" FOR INSERT WITH CHECK (true);



CREATE POLICY "winners_select_policy" ON "public"."winners" FOR SELECT USING (true);



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."_b32_decode"("p_input" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."_b32_decode"("p_input" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."_b32_decode"("p_input" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."_totp"("p_secret_base32" "text", "p_at_time" bigint) TO "anon";
GRANT ALL ON FUNCTION "public"."_totp"("p_secret_base32" "text", "p_at_time" bigint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."_totp"("p_secret_base32" "text", "p_at_time" bigint) TO "service_role";



GRANT ALL ON FUNCTION "public"."add_balance"("user_uuid" "uuid", "amount" numeric) TO "anon";
GRANT ALL ON FUNCTION "public"."add_balance"("user_uuid" "uuid", "amount" numeric) TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_balance"("user_uuid" "uuid", "amount" numeric) TO "service_role";



GRANT ALL ON FUNCTION "public"."archive_old_game_data"("p_days_to_keep" integer, "p_batch_size" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."archive_old_game_data"("p_days_to_keep" integer, "p_batch_size" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."archive_old_game_data"("p_days_to_keep" integer, "p_batch_size" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."audit_log"("p_action" "text", "p_target_type" "text", "p_target_id" "text", "p_before" "jsonb", "p_after" "jsonb", "p_chain_id" bigint) TO "anon";
GRANT ALL ON FUNCTION "public"."audit_log"("p_action" "text", "p_target_type" "text", "p_target_id" "text", "p_before" "jsonb", "p_after" "jsonb", "p_chain_id" bigint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."audit_log"("p_action" "text", "p_target_type" "text", "p_target_id" "text", "p_before" "jsonb", "p_after" "jsonb", "p_chain_id" bigint) TO "service_role";



GRANT ALL ON FUNCTION "public"."auto_finish_game_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."auto_finish_game_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."auto_finish_game_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."check_and_finish_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."check_and_finish_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_and_finish_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cleanup_old_game_data"() TO "anon";
GRANT ALL ON FUNCTION "public"."cleanup_old_game_data"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cleanup_old_game_data"() TO "service_role";



GRANT ALL ON FUNCTION "public"."client_ip_text"() TO "anon";
GRANT ALL ON FUNCTION "public"."client_ip_text"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."client_ip_text"() TO "service_role";



GRANT ALL ON FUNCTION "public"."close_shift"("p_shift_id" "uuid", "p_closing_float" numeric, "p_notes" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."close_shift"("p_shift_id" "uuid", "p_closing_float" numeric, "p_notes" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."close_shift"("p_shift_id" "uuid", "p_closing_float" numeric, "p_notes" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."create_next_game_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_next_game_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_next_game_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."create_staff_session"("p_staff_id" "uuid", "p_device_id" "uuid", "p_ip_address" "inet", "p_user_agent" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."create_staff_session"("p_staff_id" "uuid", "p_device_id" "uuid", "p_ip_address" "inet", "p_user_agent" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_staff_session"("p_staff_id" "uuid", "p_device_id" "uuid", "p_ip_address" "inet", "p_user_agent" "text") TO "service_role";



GRANT ALL ON TABLE "public"."staff" TO "anon";
GRANT ALL ON TABLE "public"."staff" TO "authenticated";
GRANT ALL ON TABLE "public"."staff" TO "service_role";



GRANT ALL ON FUNCTION "public"."current_staff"() TO "anon";
GRANT ALL ON FUNCTION "public"."current_staff"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."current_staff"() TO "service_role";



GRANT ALL ON FUNCTION "public"."current_staff_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."current_staff_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."current_staff_id"() TO "service_role";



GRANT ALL ON FUNCTION "public"."current_staff_location"() TO "anon";
GRANT ALL ON FUNCTION "public"."current_staff_location"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."current_staff_location"() TO "service_role";



GRANT ALL ON FUNCTION "public"."current_staff_role"() TO "anon";
GRANT ALL ON FUNCTION "public"."current_staff_role"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."current_staff_role"() TO "service_role";



GRANT ALL ON FUNCTION "public"."emergency_cleanup"("p_keep_last_n_rounds" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."emergency_cleanup"("p_keep_last_n_rounds" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."emergency_cleanup"("p_keep_last_n_rounds" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."enforce_audit_append_only"() TO "anon";
GRANT ALL ON FUNCTION "public"."enforce_audit_append_only"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."enforce_audit_append_only"() TO "service_role";



GRANT ALL ON FUNCTION "public"."enforce_staff_location_consistency"() TO "anon";
GRANT ALL ON FUNCTION "public"."enforce_staff_location_consistency"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."enforce_staff_location_consistency"() TO "service_role";



GRANT ALL ON FUNCTION "public"."enroll_mfa"("p_staff_id" "uuid", "p_totp_secret" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."enroll_mfa"("p_staff_id" "uuid", "p_totp_secret" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."enroll_mfa"("p_staff_id" "uuid", "p_totp_secret" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."finish_expired_rounds"() TO "anon";
GRANT ALL ON FUNCTION "public"."finish_expired_rounds"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."finish_expired_rounds"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_active_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_active_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_active_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_archive_status"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_archive_status"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_archive_status"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_game_setting"("setting_key" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_game_setting"("setting_key" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_game_setting"("setting_key" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_staff_login_data"("p_email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_staff_login_data"("p_email" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_staff_login_data"("p_email" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_staff_session_data"("p_user_id" "uuid", "p_client_ip" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_staff_session_data"("p_user_id" "uuid", "p_client_ip" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_staff_session_data"("p_user_id" "uuid", "p_client_ip" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_balance"("user_uuid" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_balance"("user_uuid" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_balance"("user_uuid" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_bets_for_round"("p_user_id" "uuid", "p_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_bets_for_round"("p_user_id" "uuid", "p_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_bets_for_round"("p_user_id" "uuid", "p_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_disposable_email"("email_address" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."is_disposable_email"("email_address" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_disposable_email"("email_address" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."list_active_staff_sessions"("p_staff_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."list_active_staff_sessions"("p_staff_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."list_active_staff_sessions"("p_staff_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."log_balance_transaction"("user_uuid" "uuid", "prev_balance" numeric, "new_bal" numeric, "trans_type" "text", "ref_id" "uuid", "descr" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."log_balance_transaction"("user_uuid" "uuid", "prev_balance" numeric, "new_bal" numeric, "trans_type" "text", "ref_id" "uuid", "descr" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_balance_transaction"("user_uuid" "uuid", "prev_balance" numeric, "new_bal" numeric, "trans_type" "text", "ref_id" "uuid", "descr" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."open_shift"("p_staff_id" "uuid", "p_location_id" "uuid", "p_opening_float" numeric, "p_currency" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."open_shift"("p_staff_id" "uuid", "p_location_id" "uuid", "p_opening_float" numeric, "p_currency" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."open_shift"("p_staff_id" "uuid", "p_location_id" "uuid", "p_opening_float" numeric, "p_currency" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."place_bet"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" character varying, "p_animal_name" character varying, "p_bet_amount" numeric, "p_currency" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."place_bet"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" character varying, "p_animal_name" character varying, "p_bet_amount" numeric, "p_currency" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."place_bet"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" character varying, "p_animal_name" character varying, "p_bet_amount" numeric, "p_currency" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."place_bet_taquilla"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" "text", "p_animal_name" "text", "p_bet_amount" numeric, "p_currency" "text", "p_shift_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."place_bet_taquilla"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" "text", "p_animal_name" "text", "p_bet_amount" numeric, "p_currency" "text", "p_shift_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."place_bet_taquilla"("p_user_id" "uuid", "p_round_id" "uuid", "p_animal_number" "text", "p_animal_name" "text", "p_bet_amount" numeric, "p_currency" "text", "p_shift_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."place_multiple_bets"("p_user_id" "uuid", "p_round_id" "uuid", "p_bets" "jsonb", "p_currency" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."place_multiple_bets"("p_user_id" "uuid", "p_round_id" "uuid", "p_bets" "jsonb", "p_currency" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."place_multiple_bets"("p_user_id" "uuid", "p_round_id" "uuid", "p_bets" "jsonb", "p_currency" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."process_round_winners"("p_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."process_round_winners"("p_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."process_round_winners"("p_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."record_staff_login_attempt"("p_staff_id" "uuid", "p_success" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."record_staff_login_attempt"("p_staff_id" "uuid", "p_success" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."record_staff_login_attempt"("p_staff_id" "uuid", "p_success" boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."refresh_staff_session"("p_current_refresh_token" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."refresh_staff_session"("p_current_refresh_token" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."refresh_staff_session"("p_current_refresh_token" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."reset_staff_password"("p_target_staff_id" "uuid", "p_new_password_hash" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."reset_staff_password"("p_target_staff_id" "uuid", "p_new_password_hash" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reset_staff_password"("p_target_staff_id" "uuid", "p_new_password_hash" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."revoke_staff_session"("p_session_token" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."revoke_staff_session"("p_session_token" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."revoke_staff_session"("p_session_token" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."search_archived_rounds"("p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_round_number" integer, "p_limit" integer, "p_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."search_archived_rounds"("p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_round_number" integer, "p_limit" integer, "p_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_archived_rounds"("p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_round_number" integer, "p_limit" integer, "p_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."search_user_archived_bets"("p_user_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_only_winners" boolean, "p_limit" integer, "p_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."search_user_archived_bets"("p_user_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_only_winners" boolean, "p_limit" integer, "p_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_user_archived_bets"("p_user_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone, "p_only_winners" boolean, "p_limit" integer, "p_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."staff_login_audit"("p_staff_id" "uuid", "p_success" boolean, "p_ip" "text", "p_reason" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."staff_login_audit"("p_staff_id" "uuid", "p_success" boolean, "p_ip" "text", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."staff_login_audit"("p_staff_id" "uuid", "p_success" boolean, "p_ip" "text", "p_reason" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."subtract_balance"("user_uuid" "uuid", "amount" numeric) TO "anon";
GRANT ALL ON FUNCTION "public"."subtract_balance"("user_uuid" "uuid", "amount" numeric) TO "authenticated";
GRANT ALL ON FUNCTION "public"."subtract_balance"("user_uuid" "uuid", "amount" numeric) TO "service_role";



GRANT ALL ON FUNCTION "public"."taquilla_recharge"("p_user_id" "uuid", "p_amount" numeric, "p_shift_id" "uuid", "p_currency" "text", "p_reason" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."taquilla_recharge"("p_user_id" "uuid", "p_amount" numeric, "p_shift_id" "uuid", "p_currency" "text", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."taquilla_recharge"("p_user_id" "uuid", "p_amount" numeric, "p_shift_id" "uuid", "p_currency" "text", "p_reason" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."track_balance_changes"() TO "anon";
GRANT ALL ON FUNCTION "public"."track_balance_changes"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."track_balance_changes"() TO "service_role";



GRANT ALL ON FUNCTION "public"."trigger_create_next_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."trigger_create_next_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."trigger_create_next_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_daily_stats"("p_date" "date") TO "anon";
GRANT ALL ON FUNCTION "public"."update_daily_stats"("p_date" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_daily_stats"("p_date" "date") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_dogblete_pool_on_bet"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_dogblete_pool_on_bet"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_dogblete_pool_on_bet"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_user_balance"("user_uuid" "uuid", "amount" numeric, "operation" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."update_user_balance"("user_uuid" "uuid", "amount" numeric, "operation" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_user_balance"("user_uuid" "uuid", "amount" numeric, "operation" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_staff_session"("p_session_token" "uuid", "p_ip_address" "inet") TO "anon";
GRANT ALL ON FUNCTION "public"."validate_staff_session"("p_session_token" "uuid", "p_ip_address" "inet") TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_staff_session"("p_session_token" "uuid", "p_ip_address" "inet") TO "service_role";



GRANT ALL ON FUNCTION "public"."verify_audit_chain"("p_chain_id" bigint) TO "anon";
GRANT ALL ON FUNCTION "public"."verify_audit_chain"("p_chain_id" bigint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."verify_audit_chain"("p_chain_id" bigint) TO "service_role";



GRANT ALL ON FUNCTION "public"."verify_mfa_code"("p_staff_id" "uuid", "p_code" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."verify_mfa_code"("p_staff_id" "uuid", "p_code" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."verify_mfa_code"("p_staff_id" "uuid", "p_code" "text") TO "service_role";



GRANT ALL ON TABLE "public"."bets" TO "anon";
GRANT ALL ON TABLE "public"."bets" TO "authenticated";
GRANT ALL ON TABLE "public"."bets" TO "service_role";



GRANT ALL ON TABLE "public"."bets_archive" TO "anon";
GRANT ALL ON TABLE "public"."bets_archive" TO "authenticated";
GRANT ALL ON TABLE "public"."bets_archive" TO "service_role";



GRANT ALL ON TABLE "public"."all_bets" TO "anon";
GRANT ALL ON TABLE "public"."all_bets" TO "authenticated";
GRANT ALL ON TABLE "public"."all_bets" TO "service_role";



GRANT ALL ON TABLE "public"."game_rounds" TO "anon";
GRANT ALL ON TABLE "public"."game_rounds" TO "authenticated";
GRANT ALL ON TABLE "public"."game_rounds" TO "service_role";



GRANT ALL ON TABLE "public"."game_rounds_archive" TO "anon";
GRANT ALL ON TABLE "public"."game_rounds_archive" TO "authenticated";
GRANT ALL ON TABLE "public"."game_rounds_archive" TO "service_role";



GRANT ALL ON TABLE "public"."all_game_rounds" TO "anon";
GRANT ALL ON TABLE "public"."all_game_rounds" TO "authenticated";
GRANT ALL ON TABLE "public"."all_game_rounds" TO "service_role";



GRANT ALL ON TABLE "public"."archive_batches" TO "anon";
GRANT ALL ON TABLE "public"."archive_batches" TO "authenticated";
GRANT ALL ON TABLE "public"."archive_batches" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."audit_logs" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."audit_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."audit_logs" TO "service_role";



GRANT ALL ON SEQUENCE "public"."audit_logs_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."audit_logs_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."audit_logs_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."auth_logs" TO "anon";
GRANT ALL ON TABLE "public"."auth_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."auth_logs" TO "service_role";



GRANT ALL ON TABLE "public"."balance_transactions" TO "anon";
GRANT ALL ON TABLE "public"."balance_transactions" TO "authenticated";
GRANT ALL ON TABLE "public"."balance_transactions" TO "service_role";



GRANT ALL ON TABLE "public"."balance_transactions_archive" TO "anon";
GRANT ALL ON TABLE "public"."balance_transactions_archive" TO "authenticated";
GRANT ALL ON TABLE "public"."balance_transactions_archive" TO "service_role";



GRANT ALL ON TABLE "public"."cash_movements" TO "anon";
GRANT ALL ON TABLE "public"."cash_movements" TO "authenticated";
GRANT ALL ON TABLE "public"."cash_movements" TO "service_role";



GRANT ALL ON TABLE "public"."daily_game_stats" TO "anon";
GRANT ALL ON TABLE "public"."daily_game_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."daily_game_stats" TO "service_role";



GRANT ALL ON TABLE "public"."dogblete_pool_transactions" TO "anon";
GRANT ALL ON TABLE "public"."dogblete_pool_transactions" TO "authenticated";
GRANT ALL ON TABLE "public"."dogblete_pool_transactions" TO "service_role";



GRANT ALL ON TABLE "public"."dogblete_pools" TO "anon";
GRANT ALL ON TABLE "public"."dogblete_pools" TO "authenticated";
GRANT ALL ON TABLE "public"."dogblete_pools" TO "service_role";



GRANT ALL ON TABLE "public"."dogblete_winners" TO "anon";
GRANT ALL ON TABLE "public"."dogblete_winners" TO "authenticated";
GRANT ALL ON TABLE "public"."dogblete_winners" TO "service_role";



GRANT ALL ON TABLE "public"."exchange_rates" TO "anon";
GRANT ALL ON TABLE "public"."exchange_rates" TO "authenticated";
GRANT ALL ON TABLE "public"."exchange_rates" TO "service_role";



GRANT ALL ON SEQUENCE "public"."game_rounds_round_number_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."game_rounds_round_number_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."game_rounds_round_number_seq" TO "service_role";



GRANT ALL ON TABLE "public"."game_settings" TO "anon";
GRANT ALL ON TABLE "public"."game_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."game_settings" TO "service_role";



GRANT ALL ON TABLE "public"."locations" TO "anon";
GRANT ALL ON TABLE "public"."locations" TO "authenticated";
GRANT ALL ON TABLE "public"."locations" TO "service_role";



GRANT ALL ON TABLE "public"."payu_payments" TO "anon";
GRANT ALL ON TABLE "public"."payu_payments" TO "authenticated";
GRANT ALL ON TABLE "public"."payu_payments" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."round_bet_stats" TO "anon";
GRANT ALL ON TABLE "public"."round_bet_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."round_bet_stats" TO "service_role";



GRANT ALL ON TABLE "public"."shifts" TO "anon";
GRANT ALL ON TABLE "public"."shifts" TO "authenticated";
GRANT ALL ON TABLE "public"."shifts" TO "service_role";



GRANT ALL ON TABLE "public"."staff_credentials" TO "anon";
GRANT ALL ON TABLE "public"."staff_credentials" TO "authenticated";
GRANT ALL ON TABLE "public"."staff_credentials" TO "service_role";



GRANT ALL ON TABLE "public"."staff_devices" TO "anon";
GRANT ALL ON TABLE "public"."staff_devices" TO "authenticated";
GRANT ALL ON TABLE "public"."staff_devices" TO "service_role";



GRANT ALL ON TABLE "public"."staff_password_history" TO "anon";
GRANT ALL ON TABLE "public"."staff_password_history" TO "authenticated";
GRANT ALL ON TABLE "public"."staff_password_history" TO "service_role";



GRANT ALL ON TABLE "public"."staff_sessions" TO "anon";
GRANT ALL ON TABLE "public"."staff_sessions" TO "authenticated";
GRANT ALL ON TABLE "public"."staff_sessions" TO "service_role";



GRANT ALL ON TABLE "public"."ticket_deliveries" TO "anon";
GRANT ALL ON TABLE "public"."ticket_deliveries" TO "authenticated";
GRANT ALL ON TABLE "public"."ticket_deliveries" TO "service_role";



GRANT ALL ON TABLE "public"."winners" TO "anon";
GRANT ALL ON TABLE "public"."winners" TO "authenticated";
GRANT ALL ON TABLE "public"."winners" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







