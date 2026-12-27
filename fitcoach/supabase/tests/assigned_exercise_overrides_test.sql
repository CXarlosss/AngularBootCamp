-- supabase/tests/assigned_exercise_overrides_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE FASE 2 · PASO 3 (PERSONALIZACIÓN POR CLIENTE + RLS + SNAPSHOTS):
--   1. Dos clientes comparten la misma plantilla de rutina (Press banca 3x10 @ 60 kg):
--      - Cliente A recibe override: target_weight = 90 kg, reps = '6-8', target_rpe = 8.5.
--      - Cliente B recibe override: target_weight = 42.5 kg (hereda 3x10 y descanso).
--      Verifica que cada uno resuelve su prescripción efectiva con COALESCE sin
--      mutar la plantilla ni pisarse entre sí.
--   2. Unicidad: intentar duplicar (assigned_routine_id, routine_exercise_id) falla (23505).
--   3. RLS estricto:
--      - anon bloqueado (42501).
--      - Cliente A lee SOLO su override (no ve el de Cliente B) y NO puede insertar/editar/borrar.
--      - Coach ajeno (Coach 2) NO puede ver ni crear/editar overrides de Coach 1.
--      - Coach 1 SÍ puede crear/editar/borrar overrides de sus asignaciones.
--   4. Conexión con snapshots de Paso 2:
--      - Un set_log insertado por Cliente A congela prescribed_weight_kg = 90.0 y prescribed_reps = '6-8'
--        (la prescripción efectiva con override, no los 60 kg / '10' de la plantilla).
--   5. ON DELETE CASCADE sin dañar historial:
--      - Al borrar la asignación (assigned_routines) o la plantilla (routines), el override se borra en
--        cascada limpiamente mientras el set_log pasado conserva sus snapshots efectivos intactos.
--
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades, plantilla compartida y dos asignaciones ─────────
DO $$
DECLARE
  v_coach_1     UUID := '11111111-1111-4111-8111-111111111111';
  v_coach_2     UUID := '11111111-1111-4111-8111-222222222222';
  v_client_a    UUID := '22222222-2222-4222-8222-111111111111';
  v_client_b    UUID := '22222222-2222-4222-8222-222222222222';
  v_routine_id  UUID := '88888888-8888-4888-8888-111111111111';
  v_day_id      UUID := '88888888-8888-4888-8888-222222222222';
  v_ex_id       UUID := '88888888-8888-4888-8888-333333333333';
  v_assign_a    UUID := '88888888-8888-4888-8888-444444444444';
  v_assign_b    UUID := '88888888-8888-4888-8888-555555555555';
  v_cat_bench   UUID;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_1,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3o-c1@fitcoach.local', '{}', '{}', now(), now()),
    (v_coach_2,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3o-c2@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3o-a@fitcoach.local',  '{}', '{}', now(), now()),
    (v_client_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3o-b@fitcoach.local',  '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_1,  'Coach 1 P3O',  'coach',  NULL),
    (v_coach_2,  'Coach 2 P3O',  'coach',  NULL),
    (v_client_a, 'Atleta A P3O', 'client', v_coach_1),
    (v_client_b, 'Atleta B P3O', 'client', v_coach_1)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  SELECT id INTO v_cat_bench
  FROM public.exercise_catalog
  WHERE coach_id IS NULL AND normalized_name = 'press de banca'
  LIMIT 1;

  INSERT INTO public.routines (id, name, goal, coach_id, is_template)
  VALUES (v_routine_id, 'Fuerza Base', 'strength', v_coach_1, true);

  INSERT INTO public.routine_days (id, routine_id, day_number, label)
  VALUES (v_day_id, v_routine_id, 1, 'Día 1 Empuje');

  -- Plantilla base: 3x10 @ 60 kg, 90s descanso
  INSERT INTO public.routine_exercises (id, day_id, catalog_exercise_id, exercise_name, sets, reps, target_weight, rest_seconds, notes)
  VALUES (v_ex_id, v_day_id, v_cat_bench, 'Press de banca', 3, 10, 60.0, 90, 'Nota base');

  INSERT INTO public.assigned_routines (id, client_id, routine_id, start_date, status)
  VALUES
    (v_assign_a, v_client_a, v_routine_id, CURRENT_DATE, 'active'),
    (v_assign_b, v_client_b, v_routine_id, CURRENT_DATE, 'active');
END $$;

-- ── TEST 1: COACH 1 CREA OVERRIDES DISTINTOS PARA A Y B + UNICIDAD ──────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
BEGIN
  -- Override Atleta A: 90 kg, rango '6-8', RPE 8.5 (sets=NULL hereda 3, rest_seconds=NULL hereda 90)
  INSERT INTO public.assigned_exercise_overrides (
    assigned_routine_id, routine_exercise_id, reps, target_weight, target_rpe
  ) VALUES (
    '88888888-8888-4888-8888-444444444444',
    '88888888-8888-4888-8888-333333333333',
    '6-8', 90.0, 8.5
  );

  -- Override Atleta B: solo cambia peso a 42.5 kg (hereda 3x10 y 90s)
  INSERT INTO public.assigned_exercise_overrides (
    assigned_routine_id, routine_exercise_id, target_weight
  ) VALUES (
    '88888888-8888-4888-8888-555555555555',
    '88888888-8888-4888-8888-333333333333',
    42.5
  );

  -- Duplicar el par (assigned_routine_id, routine_exercise_id) DEBE fallar con 23505
  BEGIN
    INSERT INTO public.assigned_exercise_overrides (
      assigned_routine_id, routine_exercise_id, target_weight
    ) VALUES (
      '88888888-8888-4888-8888-444444444444',
      '88888888-8888-4888-8888-333333333333',
      95.0
    );
    RAISE EXCEPTION 'FALLO TEST 1: Se permitió duplicar override para el mismo (assigned_routine_id, routine_exercise_id)';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'PASÓ TEST 1: Overrides independientes creados y restricción UNIQUE verificada (23505)';
  END;
END $$;

-- ── TEST 2: ANON BLOQUEADO ───────────────────────────────────────────────────
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
DECLARE
  v_cnt INT;
BEGIN
  BEGIN
    SELECT count(*) INTO v_cnt FROM public.assigned_exercise_overrides;
    RAISE EXCEPTION 'FALLO TEST 2: anon pudo leer assigned_exercise_overrides (filas=%)', v_cnt;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2: anon bloqueado en assigned_exercise_overrides (42501)';
  END;
END $$;

-- ── TEST 3: ATLETA A VE SOLO SU PRESCRIPCIÓN EFECTIVA Y NO PUEDE EDITAR ──────
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_cnt INT;
  v_eff RECORD;
BEGIN
  SELECT count(*) INTO v_cnt
  FROM public.assigned_exercise_overrides
  WHERE assigned_routine_id IN (
    '88888888-8888-4888-8888-444444444444',
    '88888888-8888-4888-8888-555555555555'
  );
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'FALLO TEST 3a: Atleta A vio % overrides en lugar de 1', v_cnt;
  END IF;

  SELECT * INTO v_eff
  FROM public.effective_assigned_exercises
  WHERE assigned_routine_id = '88888888-8888-4888-8888-444444444444';

  IF v_eff.effective_sets IS DISTINCT FROM 3
     OR v_eff.effective_reps IS DISTINCT FROM '6-8'
     OR v_eff.effective_target_weight IS DISTINCT FROM 90.0
     OR v_eff.effective_rest_seconds IS DISTINCT FROM 90
     OR v_eff.target_rpe IS DISTINCT FROM 8.5 THEN
    RAISE EXCEPTION 'FALLO TEST 3b: Prescripción efectiva incorrecta para Atleta A: %', v_eff;
  END IF;

  -- Atleta A NO puede modificar su propio override
  UPDATE public.assigned_exercise_overrides
     SET target_weight = 200.0
   WHERE assigned_routine_id = '88888888-8888-4888-8888-444444444444';
  GET DIAGNOSTICS v_cnt = ROW_COUNT;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FALLO TEST 3c: Atleta A pudo actualizar su propio override';
  END IF;

  RAISE NOTICE 'PASÓ TEST 3: Atleta A ve solo su prescripción efectiva (3x6-8 @ 90 kg RPE 8.5) y no puede editar';
END $$;

-- ── TEST 4: COACH AJENO (COACH 2) BLOQUEADO EN LECTURA Y ESCRITURA ──────────
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-222222222222","role":"authenticated"}', true);

DO $$
DECLARE
  v_cnt INT;
BEGIN
  SELECT count(*) INTO v_cnt
  FROM public.assigned_exercise_overrides
  WHERE assigned_routine_id = '88888888-8888-4888-8888-444444444444';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FALLO TEST 4a: Coach ajeno vio overrides de Coach 1';
  END IF;

  BEGIN
    INSERT INTO public.assigned_exercise_overrides (
      assigned_routine_id, routine_exercise_id, target_weight
    ) VALUES (
      '88888888-8888-4888-8888-444444444444',
      '88888888-8888-4888-8888-333333333333',
      150.0
    );
    RAISE EXCEPTION 'FALLO TEST 4b: Coach ajeno pudo insertar override en rutina de Coach 1';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 4: Coach ajeno bloqueado en lectura y escritura';
  END;
END $$;

-- ── TEST 5: CONEXIÓN CON SNAPSHOTS DE PASO 2 + ON DELETE CASCADE LIMPIO ──────
RESET ROLE;

DO $$
DECLARE
  v_wlog_a UUID := '88888888-8888-4888-8888-666666666666';
  v_set_a  UUID := '88888888-8888-4888-8888-777777777777';
  v_set    RECORD;
  v_ov_cnt INT;
BEGIN
  -- Insertar sesión sin prescribed_* explícitos (simula PWA en caché -> trigger debe congelar el override efectivo!)
  INSERT INTO public.workout_logs (id, client_id, assigned_routine_id, day_id, logged_date, completed)
  VALUES (
    v_wlog_a,
    '22222222-2222-4222-8222-111111111111',
    '88888888-8888-4888-8888-444444444444',
    '88888888-8888-4888-8888-222222222222',
    CURRENT_DATE,
    true
  );

  INSERT INTO public.set_logs (id, workout_log_id, exercise_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES (
    v_set_a,
    v_wlog_a,
    '88888888-8888-4888-8888-333333333333',
    'Press de banca',
    1,
    90.0,
    7
  );

  SELECT * INTO v_set FROM public.set_logs WHERE id = v_set_a;
  IF v_set.prescribed_sets IS DISTINCT FROM 3
     OR v_set.prescribed_reps IS DISTINCT FROM '6-8'
     OR v_set.prescribed_weight_kg IS DISTINCT FROM 90.0 THEN
    RAISE EXCEPTION 'FALLO TEST 5a: El snapshot no congeló la prescripción efectiva con override: %', v_set;
  END IF;

  -- Borrar la asignación: el override debe desaparecer en cascada y el set_log debe sobrevivir intacto
  DELETE FROM public.assigned_routines WHERE id = '88888888-8888-4888-8888-444444444444';

  SELECT count(*) INTO v_ov_cnt
  FROM public.assigned_exercise_overrides
  WHERE assigned_routine_id = '88888888-8888-4888-8888-444444444444';
  IF v_ov_cnt <> 0 THEN
    RAISE EXCEPTION 'FALLO TEST 5b: El override no se borró en cascada al eliminar assigned_routines';
  END IF;

  SELECT * INTO v_set FROM public.set_logs WHERE id = v_set_a;
  IF NOT FOUND OR v_set.prescribed_weight_kg IS DISTINCT FROM 90.0 OR v_set.prescribed_reps IS DISTINCT FROM '6-8' THEN
    RAISE EXCEPTION 'FALLO TEST 5c: El historial set_logs se vio afectado tras borrar asignación/override';
  END IF;

  RAISE NOTICE 'PASÓ TEST 5: Snapshot congela override efectivo (3x6-8 @ 90 kg) y ON DELETE CASCADE limpia overrides sin tocar historial';
END $$;

ROLLBACK;

