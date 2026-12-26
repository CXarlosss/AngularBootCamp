-- supabase/tests/server_workout_xp_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE SEGURIDAD E IDEMPOTENCIA PARA PASO 4 (4A + 4B):
--   1. Atleta NO puede hacer INSERT/UPDATE/DELETE directo en athlete_ranks.
--   2. Atleta ajeno NO puede reclamar XP por el workout_log de otro atleta.
--   3. Cálculo real en servidor desde set_logs (days + sets + progress).
--   4. Idempotencia estricta por workout_log_id (incluso tras otro entreno).
--   5. Topes anti-abuso: 60 series y salto +400 kg quedan acotados a 550 XP.
--   6. Tope diario: 3.ª sesión del mismo día otorga 0 XP adicionales.
--
-- Ejecutar en Supabase SQL Editor (en pruebas primero) después de aplicar
-- sprint11a_server_workout_xp_additive.sql y
-- sprint11b_athlete_ranks_restrictive.sql.
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades y sesiones de prueba ─────────────────────────────
DO $$
DECLARE
  v_client_a  UUID := '22222222-2222-4222-8222-111111111111';
  v_client_b  UUID := '22222222-2222-4222-8222-222222222222';
  v_wlog_prev UUID := '44444444-4444-4444-8444-111111111111'; -- Hace 3 días (80 kg)
  v_wlog_real UUID := '44444444-4444-4444-8444-222222222222'; -- Hoy: 2 series a 85 kg (+5 kg = +250 progress)
  v_wlog_spam UUID := '44444444-4444-4444-8444-333333333333'; -- Hoy (2.ª sesión): 60 series y +400 kg -> tope 550 XP
  v_wlog_3rd  UUID := '44444444-4444-4444-8444-444444444444'; -- Hoy (3.ª sesión): tope diario -> 0 XP
  i           INT;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_client_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p4-a@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p4-b@fitcoach.local', '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_client_a, 'Atleta A P4', 'client', NULL),
    (v_client_b, 'Atleta B P4', 'client', NULL)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp)
  VALUES (v_client_a, 0, 0, 0, 0, 0)
  ON CONFLICT (client_id) DO UPDATE
    SET xp_total = 0, rank_level = 0, days_xp = 0, sets_xp = 0, progress_xp = 0;

  -- Sesión previa hace 3 días (referencia de peso: Press banca 80 kg)
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES (v_wlog_prev, v_client_a, CURRENT_DATE - 3, true, now() - interval '3 days');

  INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES (v_wlog_prev, 'Press banca', 1, 80.0, 8);

  -- Sesión real de hoy: 2 series válidas a 85 kg (+5 kg sobre 80 kg => 10 + 2 + 250 = 262 XP)
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES (v_wlog_real, v_client_a, CURRENT_DATE, true, now() - interval '2 hours');

  INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES
    (v_wlog_real, 'Press banca', 1, 85.0, 8),
    (v_wlog_real, 'Press banca', 2, 85.0, 8);

  -- Sesión "abusiva" (2.ª del mismo día): 60 series y salto +400 kg -> debe quedar acotada a 10 + 40 + 500 = 550 XP
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES (v_wlog_spam, v_client_a, CURRENT_DATE, true, now() - interval '1 hour');

  FOR i IN 1..60 LOOP
    INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done)
    VALUES (v_wlog_spam, 'Press banca', i, 485.0, 10);
  END LOOP;

  -- 3.ª sesión el mismo día -> tope diario (máx 2 sesiones premiadas por fecha) -> 0 XP
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES (v_wlog_3rd, v_client_a, CURRENT_DATE, true, now());

  INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES (v_wlog_3rd, 'Sentadilla', 1, 100.0, 5);
END $$;

-- ── TEST 1: CLIENTE NO PUEDE HACER UPDATE DIRECTO EN athlete_ranks ───────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    UPDATE public.athlete_ranks
       SET xp_total = 999999, rank_level = 5
     WHERE client_id = '22222222-2222-4222-8222-111111111111';
    RAISE EXCEPTION 'FALLO TEST 1a: Atleta pudo modificar athlete_ranks directamente';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1a: UPDATE directo en athlete_ranks bloqueado (42501)';
  END;

  BEGIN
    INSERT INTO public.workout_xp_awards (workout_log_id, client_id, logged_date, total_xp)
    VALUES ('44444444-4444-4444-8444-222222222222', '22222222-2222-4222-8222-111111111111', CURRENT_DATE, 9999);
    RAISE EXCEPTION 'FALLO TEST 1b: Atleta pudo insertar en workout_xp_awards directamente';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1b: INSERT directo en workout_xp_awards bloqueado (42501)';
  END;
END $$;

-- ── TEST 2: ATLETA B NO PUEDE RECLAMAR XP DEL WORKOUT DE ATLETA A ────────────
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.award_workout_xp('44444444-4444-4444-8444-222222222222');
    RAISE EXCEPTION 'FALLO TEST 2: Atleta B pudo reclamar XP por el entrenamiento de Atleta A';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2: Reclamo de XP ajeno bloqueado (42501)';
  END;
END $$;

-- ── TEST 3: CÁLCULO REAL EN SERVIDOR PARA SESIÓN VÁLIDA (262 XP) ─────────────
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_res JSONB;
BEGIN
  v_res := public.award_workout_xp('44444444-4444-4444-8444-222222222222');
  IF (v_res->>'awardedXp')::int <> 262
     OR (v_res->>'xpTotal')::int <> 262
     OR (v_res->>'alreadyAwarded')::boolean <> false THEN
    RAISE EXCEPTION 'FALLO TEST 3: Se esperaban 262 XP, resultado: %', v_res;
  END IF;
  RAISE NOTICE 'PASÓ TEST 3: Cálculo servidor exacto (10 days + 2 sets + 250 progress = 262 XP)';
END $$;

-- ── TEST 4: TOPES ANTI-ABUSO (60 series + 400 kg -> tope 550 XP) ─────────────
DO $$
DECLARE
  v_res JSONB;
BEGIN
  v_res := public.award_workout_xp('44444444-4444-4444-8444-333333333333');
  IF (v_res->>'awardedXp')::int <> 550
     OR (v_res->>'xpTotal')::int <> 812
     OR (v_res->>'rankLevel')::int <> 1 THEN
    RAISE EXCEPTION 'FALLO TEST 4: Tope anti-abuso inesperado, resultado: %', v_res;
  END IF;
  RAISE NOTICE 'PASÓ TEST 4: Topes anti-abuso aplicados (550 XP máx, total 812 XP, rankLevel=1)';
END $$;

-- ── TEST 5: IDEMPOTENCIA ESTRICTA (REPETIR PRIMER WORKOUT TRAS OTRO) ─────────
DO $$
DECLARE
  v_res JSONB;
BEGIN
  v_res := public.award_workout_xp('44444444-4444-4444-8444-222222222222');
  IF (v_res->>'awardedXp')::int <> 0
     OR (v_res->>'xpTotal')::int <> 812
     OR (v_res->>'alreadyAwarded')::boolean <> true THEN
    RAISE EXCEPTION 'FALLO TEST 5: Idempotencia rota al reintentar workout anterior: %', v_res;
  END IF;
  RAISE NOTICE 'PASÓ TEST 5: Idempotencia por workout_log_id intacta incluso tras sesiones intermedias';
END $$;

-- ── TEST 6: TOPE DIARIO (3.ª SESIÓN MISMO DÍA -> 0 XP) ───────────────────────
DO $$
DECLARE
  v_res JSONB;
BEGIN
  v_res := public.award_workout_xp('44444444-4444-4444-8444-444444444444');
  IF (v_res->>'awardedXp')::int <> 0
     OR (v_res->>'xpTotal')::int <> 812 THEN
    RAISE EXCEPTION 'FALLO TEST 6: Tope diario de 2 sesiones no aplicado: %', v_res;
  END IF;
  RAISE NOTICE 'PASÓ TEST 6: Tope diario de 2 sesiones premiadas por fecha aplicado (0 XP)';
END $$;

ROLLBACK;

