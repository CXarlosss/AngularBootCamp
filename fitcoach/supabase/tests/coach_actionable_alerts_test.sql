-- supabase/tests/coach_actionable_alerts_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE FASE 3 (public.get_coach_actionable_alerts):
--   1. anon bloqueado (42501).
--   2. Un cliente NO puede invocar el RPC (42501).
--   3. Coach 1 recibe exactamente las alertas esperadas de sus clientes y CERO
--      de clientes de Coach 2:
--        - Atleta Inactivo (6 días sin entrenar) -> inactivity (medium, metric=6)
--        - Atleta Estancado (3 sesiones a 80 kg aunque el ejercicio se renombró
--          con mismo catalog_exercise_id) -> plateau ('Press de banca')
--        - Atleta Caída Adherencia (4 días semana pasada -> 1 esta semana)
--          -> adherence_drop (high, metric=75)
--        - Atleta Progresando (80 -> 82.5 -> 85 kg, activo ayer, 3 sesiones/sem)
--          -> 0 alertas (sin falsos positivos)
--
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

DO $$
DECLARE
  v_coach_1     UUID := '11111111-1111-4111-8111-111111111111';
  v_coach_2     UUID := '11111111-1111-4111-8111-222222222222';
  v_c_inactive  UUID := '22222222-2222-4222-8222-111111111111';
  v_c_plateau   UUID := '22222222-2222-4222-8222-222222222222';
  v_c_drop      UUID := '22222222-2222-4222-8222-333333333333';
  v_c_healthy   UUID := '22222222-2222-4222-8222-444444444444';
  v_c_other     UUID := '22222222-2222-4222-8222-555555555555'; -- De Coach 2
  v_cat_bench   UUID;
  v_w1          UUID;
  v_w2          UUID;
  v_w3          UUID;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_1,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-c1@fitcoach.local', '{}', '{}', now(), now()),
    (v_coach_2,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-c2@fitcoach.local', '{}', '{}', now(), now()),
    (v_c_inactive, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-1@fitcoach.local',  '{}', '{}', now(), now()),
    (v_c_plateau,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-2@fitcoach.local',  '{}', '{}', now(), now()),
    (v_c_drop,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-3@fitcoach.local',  '{}', '{}', now(), now()),
    (v_c_healthy,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-4@fitcoach.local',  '{}', '{}', now(), now()),
    (v_c_other,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3a-5@fitcoach.local',  '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_1,    'Coach 1 Alerts',    'coach',  NULL),
    (v_coach_2,    'Coach 2 Alerts',    'coach',  NULL),
    (v_c_inactive, 'Atleta Inactivo',   'client', v_coach_1),
    (v_c_plateau,  'Atleta Estancado',  'client', v_coach_1),
    (v_c_drop,     'Atleta Adherencia', 'client', v_coach_1),
    (v_c_healthy,  'Atleta Progresando','client', v_coach_1),
    (v_c_other,    'Atleta Ajeno C2',   'client', v_coach_2)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  SELECT id INTO v_cat_bench
  FROM public.exercise_catalog
  WHERE coach_id IS NULL AND normalized_name = 'press de banca'
  LIMIT 1;

  -- A) Atleta Inactivo: último entreno hace 6 días
  INSERT INTO public.workout_logs (client_id, logged_date, completed)
  VALUES (v_c_inactive, CURRENT_DATE - 6, true);

  -- B) Atleta Estancado: 3 sesiones en los últimos 10 días con mismo catalog_exercise_id pero texto renombrado, siempre 80 kg x 8
  v_w1 := gen_random_uuid();
  v_w2 := gen_random_uuid();
  v_w3 := gen_random_uuid();
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES
    (v_w1, v_c_plateau, CURRENT_DATE - 10, true, now() - interval '10 days'),
    (v_w2, v_c_plateau, CURRENT_DATE - 5,  true, now() - interval '5 days'),
    (v_w3, v_c_plateau, CURRENT_DATE - 1,  true, now() - interval '1 day');

  INSERT INTO public.set_logs (workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES
    (v_w1, v_cat_bench, 'Press banca',            1, 80.0, 8),
    (v_w2, v_cat_bench, 'Press de banca plano',   1, 80.0, 8),
    (v_w3, v_cat_bench, 'Bench Press (nueva v2)', 1, 80.0, 8);

  -- C) Atleta Caída Adherencia: 4 sesiones semana previa (días -13..-8), solo 1 en últimos 7 días (día -2)
  INSERT INTO public.workout_logs (client_id, logged_date, completed)
  VALUES
    (v_c_drop, CURRENT_DATE - 13, true),
    (v_c_drop, CURRENT_DATE - 11, true),
    (v_c_drop, CURRENT_DATE - 9,  true),
    (v_c_drop, CURRENT_DATE - 8,  true),
    (v_c_drop, CURRENT_DATE - 2,  true);

  -- D) Atleta Progresando (sano): 3 sesiones semana previa, 3 esta semana, subiendo 80 -> 82.5 -> 85 kg
  v_w1 := gen_random_uuid();
  v_w2 := gen_random_uuid();
  v_w3 := gen_random_uuid();
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES
    (v_w1, v_c_healthy, CURRENT_DATE - 12, true, now() - interval '12 days'),
    (gen_random_uuid(), v_c_healthy, CURRENT_DATE - 10, true, now() - interval '10 days'),
    (gen_random_uuid(), v_c_healthy, CURRENT_DATE - 8,  true, now() - interval '8 days'),
    (v_w2, v_c_healthy, CURRENT_DATE - 5,  true, now() - interval '5 days'),
    (gen_random_uuid(), v_c_healthy, CURRENT_DATE - 3,  true, now() - interval '3 days'),
    (v_w3, v_c_healthy, CURRENT_DATE - 1,  true, now() - interval '1 day');

  INSERT INTO public.set_logs (workout_log_id, catalog_exercise_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES
    (v_w1, v_cat_bench, 'Press de banca', 1, 80.0, 8),
    (v_w2, v_cat_bench, 'Press de banca', 1, 82.5, 8),
    (v_w3, v_cat_bench, 'Press de banca', 1, 85.0, 8);

  -- E) Atleta Ajeno (Coach 2): inactivo 10 días — Coach 1 NO debe verlo nunca
  INSERT INTO public.workout_logs (client_id, logged_date, completed)
  VALUES (v_c_other, CURRENT_DATE - 10, true);
END $$;

-- ── TEST 1: ANON BLOQUEADO ───────────────────────────────────────────────────
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_coach_actionable_alerts();
    RAISE EXCEPTION 'FALLO TEST 1: anon pudo invocar get_coach_actionable_alerts';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1: anon bloqueado (42501)';
  END;
END $$;

-- ── TEST 2: CLIENTE BLOQUEADO ────────────────────────────────────────────────
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_coach_actionable_alerts();
    RAISE EXCEPTION 'FALLO TEST 2: Un cliente pudo invocar get_coach_actionable_alerts';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2: Cliente bloqueado en get_coach_actionable_alerts (42501)';
  END;
END $$;

-- ── TEST 3: COACH 1 RECIBE LAS 3 ALERTAS ESPERADAS, SIN AJENOS NI FALSOS POSITIVOS
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_alerts        JSONB;
  v_has_inact     BOOLEAN;
  v_has_plateau   BOOLEAN;
  v_has_drop      BOOLEAN;
  v_has_healthy   BOOLEAN;
  v_has_other     BOOLEAN;
BEGIN
  v_alerts := public.get_coach_actionable_alerts();

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_alerts) e
    WHERE e->>'clientId' = '22222222-2222-4222-8222-111111111111'
      AND e->>'type' = 'inactivity'
      AND (e->>'metricValue')::int = 6
  ) INTO v_has_inact;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_alerts) e
    WHERE e->>'clientId' = '22222222-2222-4222-8222-222222222222'
      AND e->>'type' = 'plateau'
      AND e->>'exerciseName' = 'Press de banca'
  ) INTO v_has_plateau;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_alerts) e
    WHERE e->>'clientId' = '22222222-2222-4222-8222-333333333333'
      AND e->>'type' = 'adherence_drop'
      AND e->>'severity' = 'high'
  ) INTO v_has_drop;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_alerts) e
    WHERE e->>'clientId' = '22222222-2222-4222-8222-444444444444'
  ) INTO v_has_healthy;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_alerts) e
    WHERE e->>'clientId' = '22222222-2222-4222-8222-555555555555'
  ) INTO v_has_other;

  IF NOT v_has_inact OR NOT v_has_plateau OR NOT v_has_drop OR v_has_healthy OR v_has_other THEN
    RAISE EXCEPTION 'FALLO TEST 3: Alertas inesperadas (inact=%, plateau=%, drop=%, healthy=%, other=%). Payload: %',
      v_has_inact, v_has_plateau, v_has_drop, v_has_healthy, v_has_other, v_alerts;
  END IF;

  RAISE NOTICE 'PASÓ TEST 3: Las 3 alertas accionables funcionan con aislamiento de coach y cero falsos positivos';
END $$;

ROLLBACK;

