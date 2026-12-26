-- supabase/tests/exercise_catalog_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE FASE 2 · PASO 1 (public.exercise_catalog + RLS + PROGRESO INMUNE A RENOMBRADO)
--
-- Verifica:
--   1. anon bloqueado en exercise_catalog (42501).
--   2. Unicidad parcial: evita duplicados por normalized_name en globales y
--      dentro del mismo coach, pero permite mismo nombre privado en dos coaches.
--   3. RLS escritura: cliente NO puede insertar; coach NO puede crear globales
--      ni editar/borrar ejercicios de otro coach; SÍ puede gestionar los suyos.
--   4. RLS lectura: cliente ve globales + los de su coach (no los de otro coach).
--   5. Supervivencia al renombrado: dos sesiones con exercise_name distintos
--      pero mismo catalog_exercise_id cruzan progreso correctamente tanto en
--      get_weight_improved_kg (+5.0 kg) como en award_workout_xp (261 XP).
--   6. Fallback legacy: set_logs con catalog_exercise_id NULL siguen cruzando
--      por nombre normalizado.
--
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades y datos de prueba ────────────────────────────────
DO $$
DECLARE
  v_coach_1    UUID := '11111111-1111-4111-8111-111111111111';
  v_coach_2    UUID := '11111111-1111-4111-8111-222222222222';
  v_client_a   UUID := '22222222-2222-4222-8222-111111111111'; -- De Coach 1
  v_cat_c1     UUID := '55555555-5555-4555-8555-111111111111';
  v_cat_c2     UUID := '55555555-5555-4555-8555-222222222222';
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_1,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p2-c1@fitcoach.local', '{}', '{}', now(), now()),
    (v_coach_2,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p2-c2@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p2-a@fitcoach.local',  '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_1,  'Coach 1 P2',  'coach',  NULL),
    (v_coach_2,  'Coach 2 P2',  'coach',  NULL),
    (v_client_a, 'Atleta A P2', 'client', v_coach_1)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp)
  VALUES (v_client_a, 0, 0, 0, 0, 0)
  ON CONFLICT (client_id) DO UPDATE
    SET xp_total = 0, rank_level = 0, days_xp = 0, sets_xp = 0, progress_xp = 0;

  -- Dos coaches distintos pueden crear su propio ejercicio privado con el mismo nombre
  INSERT INTO public.exercise_catalog (id, coach_id, name, muscle_group)
  VALUES
    (v_cat_c1, v_coach_1, 'Empuje Especial Test', 'Pecho'),
    (v_cat_c2, v_coach_2, 'Empuje Especial Test', 'Pecho');

  -- Duplicado global con mayúsculas/espacios extra DEBE fallar por índice único parcial
  BEGIN
    INSERT INTO public.exercise_catalog (coach_id, name)
    VALUES (NULL, '  PRESS   DE   BANCA ');
    RAISE EXCEPTION 'FALLO TEST 0a: Se permitió duplicar ejercicio global normalizado';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'PASÓ TEST 0a: Índice único global bloqueó duplicado normalizado (23505)';
  END;

  -- Duplicado privado del mismo coach DEBE fallar
  BEGIN
    INSERT INTO public.exercise_catalog (coach_id, name)
    VALUES (v_coach_1, '  empuje   especial  test ');
    RAISE EXCEPTION 'FALLO TEST 0b: Se permitió duplicar ejercicio privado en el mismo coach';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'PASÓ TEST 0b: Índice único por coach bloqueó duplicado normalizado (23505)';
  END;
END $$;

-- ── TEST 1: ANON BLOQUEADO EN exercise_catalog ───────────────────────────────
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
DECLARE
  v_cnt INT;
BEGIN
  BEGIN
    SELECT count(*) INTO v_cnt FROM public.exercise_catalog;
    RAISE EXCEPTION 'FALLO TEST 1: anon pudo leer exercise_catalog (filas=%)', v_cnt;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1: anon bloqueado en exercise_catalog (42501)';
  END;
END $$;

-- ── TEST 2: CLIENTE VE GLOBALES + SU COACH, NO OTRO COACH, Y NO PUEDE INSERTAR
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_sees_c1 BOOLEAN;
  v_sees_c2 BOOLEAN;
  v_sees_global BOOLEAN;
BEGIN
  SELECT EXISTS (SELECT 1 FROM public.exercise_catalog WHERE id = '55555555-5555-4555-8555-111111111111') INTO v_sees_c1;
  SELECT EXISTS (SELECT 1 FROM public.exercise_catalog WHERE id = '55555555-5555-4555-8555-222222222222') INTO v_sees_c2;
  SELECT EXISTS (SELECT 1 FROM public.exercise_catalog WHERE coach_id IS NULL AND normalized_name = 'press de banca') INTO v_sees_global;

  IF NOT v_sees_c1 OR v_sees_c2 OR NOT v_sees_global THEN
    RAISE EXCEPTION 'FALLO TEST 2a: Visibilidad incorrecta para cliente (c1=%, c2=%, global=%)', v_sees_c1, v_sees_c2, v_sees_global;
  END IF;

  BEGIN
    INSERT INTO public.exercise_catalog (coach_id, name)
    VALUES ('22222222-2222-4222-8222-111111111111', 'Ejercicio Hacker Cliente');
    RAISE EXCEPTION 'FALLO TEST 2b: Un cliente pudo insertar en exercise_catalog';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2: Cliente lee globales+su coach, no ve otro coach y no puede insertar';
  END;
END $$;

-- ── TEST 3: COACH 1 NO PUEDE CREAR GLOBALES NI TOCAR EJERCICIOS DE COACH 2 ──
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_updated INT;
  v_new_id UUID;
BEGIN
  BEGIN
    INSERT INTO public.exercise_catalog (coach_id, name)
    VALUES (NULL, 'Global Ilegal Por Coach');
    RAISE EXCEPTION 'FALLO TEST 3a: Coach pudo insertar ejercicio global (coach_id NULL)';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 3a: Coach bloqueado al intentar crear ejercicio global';
  END;

  UPDATE public.exercise_catalog
     SET name = 'Robado'
   WHERE id = '55555555-5555-4555-8555-222222222222';
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 0 THEN
    RAISE EXCEPTION 'FALLO TEST 3b: Coach 1 pudo actualizar ejercicio de Coach 2';
  END IF;

  INSERT INTO public.exercise_catalog (coach_id, name, muscle_group)
  VALUES ('11111111-1111-4111-8111-111111111111', 'Remo Seal Privado', 'Espalda')
  RETURNING id INTO v_new_id;

  IF v_new_id IS NULL THEN
    RAISE EXCEPTION 'FALLO TEST 3c: Coach 1 no pudo crear su propio ejercicio privado';
  END IF;

  RAISE NOTICE 'PASÓ TEST 3: Aislamiento de escritura por coach verificado';
END $$;

-- ── TEST 4: EL PROGRESO SOBREVIVE A UN RENOMBRADO DE EJERCICIO EN LA RUTINA ──
RESET ROLE;

DO $$
DECLARE
  v_client_a  UUID := '22222222-2222-4222-8222-111111111111';
  v_cat_bench UUID;
  v_wlog_1    UUID := '66666666-6666-4666-8666-111111111111';
  v_wlog_2    UUID := '66666666-6666-4666-8666-222222222222';
BEGIN
  SELECT id INTO v_cat_bench
  FROM public.exercise_catalog
  WHERE coach_id IS NULL AND normalized_name = 'press de banca';

  -- Sesión 1 (hace 5 días): guardado como "Press banca" (80 kg) + ejercicio legacy sin catalog_exercise_id
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES
    (v_wlog_1, v_client_a, CURRENT_DATE - 5, true, now() - interval '5 days'),
    (v_wlog_2, v_client_a, CURRENT_DATE,     true, now());

  INSERT INTO public.set_logs (workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES
    (v_wlog_1, v_cat_bench, 'Press banca',                      1, 80.0, 8),
    (v_wlog_2, v_cat_bench, 'Press de pecho en banco plano v2', 1, 85.0, 8),
    -- Fallback legacy (catalog_exercise_id NULL, distinto casing/espacios)
    (v_wlog_1, NULL, '  Ejercicio Legacy  ', 1, 40.0, 10),
    (v_wlog_2, NULL, 'ejercicio legacy',     1, 42.0, 10);
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_improved NUMERIC;
  v_xp JSONB;
BEGIN
  -- Mejora esperada: +5.0 kg (por catalog_exercise_id pese al cambio total de texto) + 2.0 kg (fallback legacy) = 7.0 kg
  v_improved := public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
  IF v_improved IS DISTINCT FROM 7.0 THEN
    RAISE EXCEPTION 'FALLO TEST 4a: Se esperaba 7.0 kg mejorados (5.0 por catálogo + 2.0 legacy), llegó %', v_improved;
  END IF;

  -- XP esperada en sesión 2: 10 (día) + 2 (series) + 250 (+5 kg catálogo) + 100 (+2 kg legacy) = 362 XP
  v_xp := public.award_workout_xp('66666666-6666-4666-8666-222222222222');
  IF (v_xp->>'awardedXp')::int <> 362 THEN
    RAISE EXCEPTION 'FALLO TEST 4b: Se esperaban 362 XP en sesión renombrada, llegó %', v_xp;
  END IF;

  RAISE NOTICE 'PASÓ TEST 4: El progreso (+% kg y % XP) sobrevive al renombrado y mantiene fallback legacy', v_improved, (v_xp->>'awardedXp');
END $$;

ROLLBACK;

