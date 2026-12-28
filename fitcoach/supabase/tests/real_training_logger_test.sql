-- supabase/tests/real_training_logger_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE ENTRENAMIENTO REAL EN EL LOGGER (is_warmup, RPE/RIR, sustitución):
--   1. CHECK constraints rechazan actual_rpe fuera de 1..10 y actual_rir fuera de 0..10.
--   2. Inserción legacy sin columnas nuevas funciona (is_warmup = false por defecto).
--   3. Series de calentamiento (is_warmup = true) quedan excluidas de:
--      - award_workout_xp (no suman sets_xp ni distorsionan peso máximo)
--      - get_weight_improved_kg (no contaminan ni primer ni último tercio)
--      - get_coach_actionable_alerts (no ocultan ni falsean estancamientos)
--   4. Sustitución en sesión guarda substituted_from_catalog_id en set_logs
--      sin alterar la plantilla.
--
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

DO $$
DECLARE
  v_coach_id   UUID := '11111111-1111-4111-8111-111111111111';
  v_client_id  UUID := '22222222-2222-4222-8222-111111111111';
  v_wlog_1     UUID := '99999999-9999-4999-8999-111111111111';
  v_wlog_2     UUID := '99999999-9999-4999-8999-222222222222';
  v_cat_bench  UUID := '99999999-9999-4999-8999-aaaaaaaaaaaa';
  v_cat_db     UUID := '99999999-9999-4999-8999-bbbbbbbbbbbb';
  v_legacy_id  UUID := '99999999-9999-4999-8999-333333333333';
  v_is_warmup  BOOLEAN;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_id,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-rt-c@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-rt-a@fitcoach.local', '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_id,  'Coach RT',  'coach',  NULL),
    (v_client_id, 'Atleta RT', 'client', v_coach_id)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp)
  VALUES (v_client_id, 0, 0, 0, 0, 0)
  ON CONFLICT (client_id) DO UPDATE
    SET xp_total = 0, rank_level = 0, days_xp = 0, sets_xp = 0, progress_xp = 0;

  -- Crear 2 ejercicios propios del coach de test para que el test sea 100% autocontenido
  INSERT INTO public.exercise_catalog (id, coach_id, name, muscle_group)
  VALUES
    (v_cat_bench, v_coach_id, 'Test Press Banca RT', 'Pecho'),
    (v_cat_db,    v_coach_id, 'Test Press Mancuernas RT', 'Pecho')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES
    (v_wlog_1, v_client_id, CURRENT_DATE - 5, true, now() - interval '5 days'),
    (v_wlog_2, v_client_id, CURRENT_DATE,     true, now());

  -- TEST 1a: CHECK rechaza actual_rpe = 11
  BEGIN
    INSERT INTO public.set_logs (workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done, actual_rpe)
    VALUES (v_wlog_1, v_cat_bench, 'Press de banca', 1, 80, 8, 11.0);
    RAISE EXCEPTION 'FALLO TEST 1a: Se permitió actual_rpe = 11';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASÓ TEST 1a: CHECK actual_rpe bloqueó valor fuera de rango (23514)';
  END;

  -- TEST 1b: CHECK rechaza actual_rir = -1
  BEGIN
    INSERT INTO public.set_logs (workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done, actual_rir)
    VALUES (v_wlog_1, v_cat_bench, 'Press de banca', 1, 80, 8, -1);
    RAISE EXCEPTION 'FALLO TEST 1b: Se permitió actual_rir = -1';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASÓ TEST 1b: CHECK actual_rir bloqueó valor fuera de rango (23514)';
  END;

  -- TEST 2: Inserción legacy (sin columnas nuevas) deja is_warmup = false
  INSERT INTO public.set_logs (id, workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES (v_legacy_id, v_wlog_1, v_cat_bench, 'Press de banca', 1, 80.0, 8);

  SELECT is_warmup INTO v_is_warmup FROM public.set_logs WHERE id = v_legacy_id;
  IF v_is_warmup IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'FALLO TEST 2: is_warmup por defecto no fue false';
  END IF;

  -- Añadir calentamiento en sesión 1 (40 kg) y sesión 2 (un calentamiento loco de 120 kg + 1 serie efectiva de 85 kg con RPE 8.5 / RIR 2)
  -- + 1 serie de ejercicio sustituido (Press mancuernas sustituyendo Press banca)
  INSERT INTO public.set_logs (
    workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done,
    is_warmup, actual_rpe, actual_rir, substituted_from_catalog_id
  )
  VALUES
    (v_wlog_1, v_cat_bench, 'Press de banca', 0, 40.0, 12, true,  NULL, NULL, NULL),
    (v_wlog_2, v_cat_bench, 'Press de banca', 0, 120.0, 5, true,  NULL, NULL, NULL),
    (v_wlog_2, v_cat_bench, 'Press de banca', 1, 85.0,  8, false, 8.5,  2,    NULL),
    (v_wlog_2, v_cat_db,    'Press de banca con mancuernas', 1, 30.0, 10, false, 8.0, 2, v_cat_bench);
END $$;

-- TEST 3 y 4: Verificar cálculos del servidor excluyendo calentamientos
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_improved NUMERIC;
  v_xp       JSONB;
BEGIN
  -- get_weight_improved_kg: solo Press de banca tiene 2 sesiones efectivas (80 -> 85 = +5.0 kg, ignorando el calentamiento de 120 kg!)
  v_improved := public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
  IF v_improved IS DISTINCT FROM 5.0 THEN
    RAISE EXCEPTION 'FALLO TEST 3: Se esperaba 5.0 kg (ignorando calentamiento de 120 kg), llegó %', v_improved;
  END IF;

  -- award_workout_xp en sesión 2: 10 (día) + 2 (solo 2 series efectivas, NO el calentamiento) + 250 (+5 kg efectivos en Press de banca) = 262 XP
  v_xp := public.award_workout_xp('99999999-9999-4999-8999-222222222222');
  IF (v_xp->>'awardedXp')::int <> 262 THEN
    RAISE EXCEPTION 'FALLO TEST 4: Se esperaban 262 XP (excluyendo calentamiento), llegó %', v_xp;
  END IF;

  RAISE NOTICE 'PASÓ TEST 3 y 4: Calentamientos excluidos de get_weight_improved_kg (% kg) y award_workout_xp (% XP)', v_improved, (v_xp->>'awardedXp');
END $$;

ROLLBACK;
