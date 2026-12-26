-- supabase/tests/immutable_workout_history_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST OBLIGATORIO DE FASE 2 · PASO 2 (HISTORIAL INMUTABLE):
--   1. Crea una rutina asignada y registra un workout_log con set_logs
--      (probando tanto snapshots enviados por el cliente como auto-relleno por
--      trigger para PWAs antiguas en caché).
--   2. Simula que el coach EDITA el nombre de la rutina, el día y el
--      exercise_name / sets / reps / target_weight del ejercicio.
--      Verifica que los snapshots históricos NO cambian.
--   3. Simula que el coach BORRA la rutina completa (DELETE FROM routines).
--      Verifica que:
--        - El DELETE NO falla por clave foránea.
--        - NO se borra en cascada ningún workout_log ni set_log.
--        - assigned_routine_id, day_id y exercise_id pasan limpiamente a NULL.
--        - routine_name_snapshot, day_label_snapshot, day_number_snapshot,
--          exercise_name, catalog_exercise_id y prescribed_* quedan intactos.
--   4. Verifica que un reintento UPSERT de una PWA antigua (con snapshots NULL)
--      NO sobrescribe los snapshots ya congelados.
--
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

DO $$
DECLARE
  v_coach_id     UUID := '11111111-1111-4111-8111-111111111111';
  v_client_id    UUID := '22222222-2222-4222-8222-111111111111';
  v_routine_id   UUID := '77777777-7777-4777-8777-111111111111';
  v_day_id       UUID := '77777777-7777-4777-8777-222222222222';
  v_exercise_id  UUID := '77777777-7777-4777-8777-333333333333';
  v_assigned_id  UUID := '77777777-7777-4777-8777-444444444444';
  v_wlog_new_id  UUID := '77777777-7777-4777-8777-555555555555'; -- PWA nueva (con snapshots)
  v_wlog_old_id  UUID := '77777777-7777-4777-8777-666666666666'; -- PWA vieja (snapshots NULL -> trigger)
  v_set_new_id   UUID := '77777777-7777-4777-8777-777777777777';
  v_set_old_id   UUID := '77777777-7777-4777-8777-888888888888';
  v_cat_bench    UUID;

  v_wlog         RECORD;
  v_set          RECORD;
BEGIN
  -- 0. Identidades de prueba
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_id,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p2s2-c@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p2s2-a@fitcoach.local', '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_id,  'Coach P2S2',  'coach',  NULL),
    (v_client_id, 'Atleta P2S2', 'client', v_coach_id)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  SELECT id INTO v_cat_bench
  FROM public.exercise_catalog
  WHERE coach_id IS NULL AND normalized_name = 'press de banca'
  LIMIT 1;

  -- 1. Crear rutina, día, ejercicio y asignación
  INSERT INTO public.routines (id, name, goal, coach_id, is_template)
  VALUES (v_routine_id, 'Torso / Pierna', 'hypertrophy', v_coach_id, false);

  INSERT INTO public.routine_days (id, routine_id, day_number, label)
  VALUES (v_day_id, v_routine_id, 1, 'Torso A');

  INSERT INTO public.routine_exercises (id, day_id, catalog_exercise_id, exercise_name, sets, reps, target_weight, rest_seconds)
  VALUES (v_exercise_id, v_day_id, v_cat_bench, 'Press de banca', 4, 8, 80.0, 120);

  INSERT INTO public.assigned_routines (id, client_id, routine_id, start_date, status)
  VALUES (v_assigned_id, v_client_id, v_routine_id, CURRENT_DATE - 7, 'active');

  -- 2a. Sesión insertada por PWA nueva (envía snapshots explícitos)
  INSERT INTO public.workout_logs (
    id, client_id, assigned_routine_id, day_id, logged_date, completed,
    routine_name_snapshot, day_label_snapshot, day_number_snapshot
  )
  VALUES (
    v_wlog_new_id, v_client_id, v_assigned_id, v_day_id, CURRENT_DATE - 2, true,
    'Torso / Pierna', 'Torso A', 1
  );

  INSERT INTO public.set_logs (
    id, workout_log_id, exercise_id, catalog_exercise_id, exercise_name,
    set_number, weight_kg, reps_done,
    prescribed_sets, prescribed_reps, prescribed_weight_kg
  )
  VALUES (
    v_set_new_id, v_wlog_new_id, v_exercise_id, v_cat_bench, 'Press de banca',
    1, 82.5, 8,
    4, '8', 80.0
  );

  -- 2b. Sesión insertada por PWA antigua en caché (snapshots NULL -> trigger los congela)
  INSERT INTO public.workout_logs (
    id, client_id, assigned_routine_id, day_id, logged_date, completed
  )
  VALUES (
    v_wlog_old_id, v_client_id, v_assigned_id, v_day_id, CURRENT_DATE - 1, true
  );

  INSERT INTO public.set_logs (
    id, workout_log_id, exercise_id, exercise_name, set_number, weight_kg, reps_done
  )
  VALUES (
    v_set_old_id, v_wlog_old_id, v_exercise_id, 'Press de banca', 1, 85.0, 8
  );

  -- 3. TEST 1: El coach EDITA la rutina, el día y el ejercicio
  UPDATE public.routines SET name = 'Rutina Cambiada' WHERE id = v_routine_id;
  UPDATE public.routine_days SET label = 'Empuje Modificado', day_number = 3 WHERE id = v_day_id;
  UPDATE public.routine_exercises
     SET exercise_name = 'Press inclinado cambiado',
         sets = 5,
         reps = 12,
         target_weight = 95.0
   WHERE id = v_exercise_id;

  SELECT * INTO v_wlog FROM public.workout_logs WHERE id = v_wlog_old_id;
  IF v_wlog.routine_name_snapshot IS DISTINCT FROM 'Torso / Pierna'
     OR v_wlog.day_label_snapshot IS DISTINCT FROM 'Torso A'
     OR v_wlog.day_number_snapshot IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'FALLO TEST 1a: Snapshot de workout_log cambió tras editar rutina: %', v_wlog;
  END IF;

  SELECT * INTO v_set FROM public.set_logs WHERE id = v_set_old_id;
  IF v_set.exercise_name IS DISTINCT FROM 'Press de banca'
     OR v_set.catalog_exercise_id IS DISTINCT FROM v_cat_bench
     OR v_set.prescribed_sets IS DISTINCT FROM 4
     OR v_set.prescribed_reps IS DISTINCT FROM '8'
     OR v_set.prescribed_weight_kg IS DISTINCT FROM 80.0 THEN
    RAISE EXCEPTION 'FALLO TEST 1b: Snapshot de set_log cambió tras editar ejercicio: %', v_set;
  END IF;
  RAISE NOTICE 'PASÓ TEST 1: Editar rutina/ejercicio no alteró los snapshots pasados';

  -- 4. TEST 2: Reintento UPSERT desde PWA vieja (con snapshots NULL) NO borra lo congelado
  INSERT INTO public.workout_logs (id, client_id, assigned_routine_id, day_id, logged_date, completed)
  VALUES (v_wlog_new_id, v_client_id, v_assigned_id, v_day_id, CURRENT_DATE - 2, true)
  ON CONFLICT (id) DO UPDATE
    SET completed = EXCLUDED.completed,
        routine_name_snapshot = NULL,
        day_label_snapshot = NULL;

  SELECT * INTO v_wlog FROM public.workout_logs WHERE id = v_wlog_new_id;
  IF v_wlog.routine_name_snapshot IS DISTINCT FROM 'Torso / Pierna'
     OR v_wlog.day_label_snapshot IS DISTINCT FROM 'Torso A' THEN
    RAISE EXCEPTION 'FALLO TEST 2: Un UPSERT con NULL borró el snapshot congelado: %', v_wlog;
  END IF;
  RAISE NOTICE 'PASÓ TEST 2: Reintento UPSERT sin snapshots no sobrescribe snapshots congelados';

  -- 5. TEST 3: El coach BORRA la rutina completa (cascada a days, exercises y assigned_routines)
  DELETE FROM public.routines WHERE id = v_routine_id;

  -- Verificar que ambos workout_logs siguen vivos, con FKs a NULL y snapshots intactos
  SELECT * INTO v_wlog FROM public.workout_logs WHERE id = v_wlog_new_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FALLO TEST 3a: workout_log fue borrado en cascada al eliminar la rutina';
  END IF;
  IF v_wlog.assigned_routine_id IS NOT NULL OR v_wlog.day_id IS NOT NULL THEN
    RAISE EXCEPTION 'FALLO TEST 3b: Las FKs de workout_log no pasaron a NULL: assigned=%, day=%', v_wlog.assigned_routine_id, v_wlog.day_id;
  END IF;
  IF v_wlog.routine_name_snapshot IS DISTINCT FROM 'Torso / Pierna'
     OR v_wlog.day_label_snapshot IS DISTINCT FROM 'Torso A'
     OR v_wlog.day_number_snapshot IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'FALLO TEST 3c: Snapshots de workout_log perdidos tras DELETE de rutina';
  END IF;

  -- Verificar que ambos set_logs siguen vivos, con exercise_id NULL y todos sus datos intactos
  SELECT * INTO v_set FROM public.set_logs WHERE id = v_set_new_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FALLO TEST 3d: set_log fue borrado en cascada al eliminar la rutina';
  END IF;
  IF v_set.exercise_id IS NOT NULL THEN
    RAISE EXCEPTION 'FALLO TEST 3e: set_logs.exercise_id no pasó a NULL tras DELETE de rutina';
  END IF;
  IF v_set.exercise_name IS DISTINCT FROM 'Press de banca'
     OR v_set.catalog_exercise_id IS DISTINCT FROM v_cat_bench
     OR v_set.prescribed_sets IS DISTINCT FROM 4
     OR v_set.prescribed_reps IS DISTINCT FROM '8'
     OR v_set.prescribed_weight_kg IS DISTINCT FROM 80.0
     OR v_set.weight_kg IS DISTINCT FROM 82.5
     OR v_set.reps_done IS DISTINCT FROM 8 THEN
    RAISE EXCEPTION 'FALLO TEST 3f: Datos/prescripción de set_log alterados tras DELETE de rutina: %', v_set;
  END IF;

  RAISE NOTICE 'PASÓ TEST 3: DELETE de rutina completado sin error FK; historial y snapshots 100%% intactos';
END $$;

ROLLBACK;

