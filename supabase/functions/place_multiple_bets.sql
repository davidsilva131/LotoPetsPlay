-- =====================================================
-- Función: place_multiple_bets
-- Propósito: Procesar apuestas múltiples de forma atómica
-- Uso: Se llama desde la API route /api/bets/multiple
-- =====================================================

CREATE OR REPLACE FUNCTION place_multiple_bets(
  p_user_id UUID,
  p_round_id UUID,
  p_bets JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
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
  v_existing_bets NUMERIC;
  v_max_per_round NUMERIC;
BEGIN
  -- 1. Validar que el usuario existe
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Usuario no encontrado'
    );
  END IF;

  -- 2. Validar que la ronda está activa
  IF NOT EXISTS (
    SELECT 1 FROM game_rounds
    WHERE id = p_round_id
    AND (status = 'active' OR status = 'betting')
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'La ronda no está activa'
    );
  END IF;

  -- 3. Validar que hay apuestas
  IF jsonb_array_length(p_bets) = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Debes seleccionar al menos un animal para apostar'
    );
  END IF;

  -- 4. Obtener saldo actual con lock para evitar race conditions
  SELECT balance INTO v_balance
  FROM profiles
  WHERE id = p_user_id
  FOR UPDATE;

  -- 5. Calcular el total a apostar
  FOR v_bet_item IN SELECT * FROM jsonb_array_elements(p_bets)
  LOOP
    v_total_bet := v_total_bet + ((v_bet_item->>'betAmount')::NUMERIC);
    v_count := v_count + 1;
  END LOOP;

  -- 6. Validar que el usuario tiene saldo suficiente
  IF v_balance < v_total_bet THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Saldo insuficiente. Tu saldo es $' || v_balance || ' USD'
    );
  END IF;

  -- 7. Validar que no excede el límite por ronda
  SELECT COALESCE(SUM(bet_amount), 0) INTO v_existing_bets
  FROM bets
  WHERE user_id = p_user_id AND round_id = p_round_id;

  SELECT COALESCE(value::NUMERIC, 1000) INTO v_max_per_round
  FROM game_settings
  WHERE key = 'max_total_bet_per_round';

  IF (v_existing_bets + v_total_bet) > v_max_per_round THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Excedes el límite por ronda. Te quedan $' || (v_max_per_round - v_existing_bets) || ' USD disponibles'
    );
  END IF;

  -- 8. Insertar todas las apuestas en un loop
  FOR v_bet_item IN SELECT * FROM jsonb_array_elements(p_bets)
  LOOP
    -- Determinar el multiplicador (100x para Dogblette #27, 50x para demás)
    IF (v_bet_item->>'animalNumber') = '27' THEN
      v_multiplier := 100;
    ELSE
      v_multiplier := 50;
    END IF;

    v_potential_win := ((v_bet_item->>'betAmount')::NUMERIC) * v_multiplier;

    INSERT INTO bets (round_id, user_id, animal_number, animal_name, bet_amount, potential_win, created_at, updated_at)
    VALUES (
      p_round_id,
      p_user_id,
      v_bet_item->>'animalNumber',
      v_bet_item->>'animalName',
      (v_bet_item->>'betAmount')::NUMERIC,
      v_potential_win,
      NOW(),
      NOW()
    )
    RETURNING id INTO v_new_id;

    v_bet_ids := array_append(v_bet_ids, v_new_id::TEXT);
  END LOOP;

  -- 9. Descontar saldo del usuario
  UPDATE profiles
  SET balance = balance - v_total_bet, updated_at = NOW()
  WHERE id = p_user_id;

  -- 10. Retornar éxito
  RETURN jsonb_build_object(
    'success', true,
    'bet_ids', to_jsonb(v_bet_ids),
    'new_balance', v_balance - v_total_bet,
    'total_bet_amount', v_total_bet,
    'bets_count', v_count,
    'message', 'Apuestas múltiples realizadas exitosamente'
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Error al procesar las apuestas: ' || SQLERRM
    );
END;
$$;

-- Permisos para la función
GRANT EXECUTE ON FUNCTION place_multiple_bets TO anon;
GRANT EXECUTE ON FUNCTION place_multiple_bets TO authenticated;

-- =====================================================
-- NOTAS:
-- 1. SECURITY DEFINER ejecuta la función con los permisos del creador
-- 2. FOR UPDATE bloquea la fila de profiles para evitar race conditions
-- 3. Si cualquier apuesta falla, toda la transacción se revierte (atomicidad)
-- 4. La validación de saldo se hace dentro de la función para mayor seguridad
-- =====================================================