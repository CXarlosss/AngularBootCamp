-- supabase/tests/weight_improved_rpc_security_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE SEGURIDAD PARA public.get_weight_improved_kg(UUID)
-- Ejecutar en Supabase SQL Editor (preferiblemente en entorno de pruebas)
-- después de aplicar sprint9_fix_weight_improved_rpc_auth.sql.
--
-- Toda la prueba se ejecuta dentro de una transacción con ROLLBACK al final
-- para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades y entrenamientos de prueba ───────────────────────
DO $$
DECLARE
  v_coach_1   UUID := '11111111-1111-4111-8111-111111111111';
  v_coach_2   UUID := '11111111-1111-4111-8111-222222222222'; -- Coach ajeno
  v_client_a  UUID := '22222222-2222-4222-8222-111111111111'; -- Atleta de Coach 1
  v_client_b  UUID := '22222222-2222-4222-8222-222222222222'; -- Atleta de Coach 2
  v_client_c  UUID := '22222222-2222-4222-8222-333333333333'; -- Atleta sin coach_id (NULL)

  v_wlog_1    UUID := '33333333-3333-4333-8333-111111111111';
  v_wlog_2    UUID := '33333333-3333-4333-8333-222222222222';
  v_wlog_3    UUID := '33333333-3333-4333-8333-333333333333';
BEGIN
  -- Crear usuarios base en auth.users para respetar FK profiles.id -> auth.users(id)
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_1,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-coach-1@fitcoach.local',  '{}', '{}', now(), now()),
    (v_coach_2,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-coach-2@fitcoach.local',  '{}', '{}', now(), now()),
    (v_client_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-client-a@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-client-b@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-client-c@fitcoach.local', '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  -- Asegurar perfiles y vinculación Coach 1 <-> Client A (y Client C sin coach_id)
  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_1,  'Coach 1 Test',     'coach',  NULL),
    (v_coach_2,  'Coach 2 Ajeno',    'coach',  NULL),
    (v_client_a, 'Atleta A Test',    'client', v_coach_1),
    (v_client_b, 'Atleta B Ajeno',   'client', v_coach_2),
    (v_client_c, 'Atleta C SinCoach','client', NULL)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  -- Insertar 3 sesiones completadas para Atleta A (80 kg -> 85 kg -> 92.5 kg => mejora esperada = 12.5 kg)
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed)
  VALUES
    (v_wlog_1, v_client_a, CURRENT_DATE - 10, true),
    (v_wlog_2, v_client_a, CURRENT_DATE - 5,  true),
    (v_wlog_3, v_client_a, CURRENT_DATE - 1,  true);

  INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done)
  VALUES
    (v_wlog_1, 'Press banca', 1, 80.0, 8),
    (v_wlog_2, 'Press banca', 1, 85.0, 8),
    (v_wlog_3, 'Press banca', 1, 92.5, 8);
END $$;

-- ── TEST 1: ANON NO PUEDE EJECUTAR EL RPC (DEBE FALLAR) ──────────────────────
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
    RAISE EXCEPTION 'FALLO DE SEGURIDAD: El rol anon pudo ejecutar get_weight_improved_kg';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1: anon bloqueado correctamente (42501)';
  END;
END $$;

-- ── TEST 1b: ROL AUTHENTICATED PERO SIN SESIÓN (auth.uid() IS NULL) ──────────
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
    RAISE EXCEPTION 'FALLO DE SEGURIDAD: auth.uid() NULL pudo consultar datos de Atleta A';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1b: auth.uid() NULL bloqueado explícitamente dentro del RPC (42501)';
  END;
END $$;

-- ── TEST 2: ATLETA AJENO NO PUEDE CONSULTAR DATOS DE ATLETA A (DEBE FALLAR) ──
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
    RAISE EXCEPTION 'FALLO DE SEGURIDAD: Atleta B pudo consultar datos de Atleta A';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2: Atleta ajeno bloqueado correctamente (42501)';
  END;
END $$;

-- ── TEST 3: COACH AJENO NO PUEDE CONSULTAR DATOS DE ATLETA A (DEBE FALLAR) ───
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-222222222222","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
    RAISE EXCEPTION 'FALLO DE SEGURIDAD: Coach ajeno pudo consultar datos de Atleta A';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 3: Coach ajeno bloqueado correctamente (42501)';
  END;
END $$;

-- ── TEST 4: UUID INEXISTENTE TAMBIÉN FALLA CON 42501 (SIN ORÁCULO) ───────────
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_weight_improved_kg('99999999-9999-4999-8999-999999999999');
    RAISE EXCEPTION 'FALLO DE SEGURIDAD: Se permitió consultar un UUID ajeno/inexistente';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 4: UUID inexistente/ajeno rechazado con el mismo error 42501';
  END;
END $$;

-- ── TEST 5: EL PROPIO ATLETA A SÍ PUEDE CONSULTAR SUS DATOS (DEBE DAR 12.5) ──
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_result NUMERIC;
BEGIN
  v_result := public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
  IF v_result IS DISTINCT FROM 12.5 THEN
    RAISE EXCEPTION 'FALLO TEST 5: Se esperaba 12.5 kg para el propio atleta, llegó %', v_result;
  END IF;
  RAISE NOTICE 'PASÓ TEST 5: Atleta A consultó su propio progreso correctamente (% kg)', v_result;
END $$;

-- ── TEST 6: COACH 1 (VINCULADO) SÍ PUEDE CONSULTAR A ATLETA A (DEBE DAR 12.5)
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_result NUMERIC;
BEGIN
  v_result := public.get_weight_improved_kg('22222222-2222-4222-8222-111111111111');
  IF v_result IS DISTINCT FROM 12.5 THEN
    RAISE EXCEPTION 'FALLO TEST 6: Se esperaba 12.5 kg para el coach vinculado, llegó %', v_result;
  END IF;
  RAISE NOTICE 'PASÓ TEST 6: Coach vinculado consultó el progreso de Atleta A correctamente (% kg)', v_result;
END $$;

-- ── TEST 7: ATLETA SIN coach_id (NULL) — AJENOS BLOQUEADOS, ÉL MISMO PERMITIDO
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_weight_improved_kg('22222222-2222-4222-8222-333333333333');
    RAISE EXCEPTION 'FALLO DE SEGURIDAD: Coach 1 pudo consultar a Atleta C (sin coach_id)';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 7a: Coach no puede consultar a atleta con coach_id NULL (42501)';
  END;
END $$;

SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-333333333333","role":"authenticated"}', true);

DO $$
DECLARE
  v_result NUMERIC;
BEGIN
  v_result := public.get_weight_improved_kg('22222222-2222-4222-8222-333333333333');
  IF v_result IS DISTINCT FROM 0.0 THEN
    RAISE EXCEPTION 'FALLO TEST 7b: Se esperaba 0.0 kg para Atleta C sin sesiones, llegó %', v_result;
  END IF;
  RAISE NOTICE 'PASÓ TEST 7b: Atleta sin coach_id consultó sus propios datos correctamente (% kg)', v_result;
END $$;

ROLLBACK;

