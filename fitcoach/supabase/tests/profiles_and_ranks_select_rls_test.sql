-- supabase/tests/profiles_and_ranks_select_rls_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE SEGURIDAD PARA PASO 1B:
--   - public.profiles (SELECT restringido a propio + coach/clientes vinculados)
--   - public.athlete_ranks (coach solo ve rangos de sus propios clientes)
--
-- Ejecutar en Supabase SQL Editor (en entorno de pruebas primero)
-- después de aplicar sprint9b_fix_profiles_and_ranks_select_rls.sql.
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades y rangos de prueba ───────────────────────────────
DO $$
DECLARE
  v_coach_1   UUID := '11111111-1111-4111-8111-111111111111';
  v_coach_2   UUID := '11111111-1111-4111-8111-222222222222';
  v_client_a  UUID := '22222222-2222-4222-8222-111111111111'; -- De Coach 1
  v_client_b  UUID := '22222222-2222-4222-8222-222222222222'; -- De Coach 2
  v_client_c  UUID := '22222222-2222-4222-8222-333333333333'; -- Sin coach (NULL)
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_1,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p1b-c1@fitcoach.local', '{}', '{}', now(), now()),
    (v_coach_2,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p1b-c2@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p1b-a@fitcoach.local',  '{}', '{}', now(), now()),
    (v_client_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p1b-b@fitcoach.local',  '{}', '{}', now(), now()),
    (v_client_c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p1b-c@fitcoach.local',  '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id)
  VALUES
    (v_coach_1,  'Coach 1 P1B',       'coach',  NULL),
    (v_coach_2,  'Coach 2 P1B',       'coach',  NULL),
    (v_client_a, 'Atleta A P1B',      'client', v_coach_1),
    (v_client_b, 'Atleta B P1B',      'client', v_coach_2),
    (v_client_c, 'Atleta C SinCoach', 'client', NULL)
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role      = EXCLUDED.role,
        coach_id  = EXCLUDED.coach_id;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp)
  VALUES
    (v_client_a, 1500, 1, 500, 500, 500),
    (v_client_b, 2500, 2, 1000, 1000, 500),
    (v_client_c,  500, 1, 200, 200, 100)
  ON CONFLICT (client_id) DO UPDATE
    SET xp_total   = EXCLUDED.xp_total,
        rank_level = EXCLUDED.rank_level;
END $$;

-- ── TEST 1: ANON NO PUEDE LEER profiles NI athlete_ranks ─────────────────────
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
DECLARE
  v_cnt INT;
BEGIN
  BEGIN
    SELECT count(*) INTO v_cnt FROM public.profiles;
    RAISE EXCEPTION 'FALLO TEST 1a: anon pudo ejecutar SELECT en profiles (filas=%)', v_cnt;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1a: anon bloqueado en profiles (42501)';
  END;

  BEGIN
    SELECT count(*) INTO v_cnt FROM public.athlete_ranks;
    RAISE EXCEPTION 'FALLO TEST 1b: anon pudo ejecutar SELECT en athlete_ranks (filas=%)', v_cnt;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1b: anon bloqueado en athlete_ranks (42501)';
  END;
END $$;

-- ── TEST 2: AUTHENTICATED SIN SESIÓN (auth.uid() NULL) NO VE FILAS ───────────
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
DECLARE
  v_profiles_cnt INT;
  v_ranks_cnt INT;
BEGIN
  SELECT count(*) INTO v_profiles_cnt
  FROM public.profiles
  WHERE id IN (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-222222222222',
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  SELECT count(*) INTO v_ranks_cnt
  FROM public.athlete_ranks
  WHERE client_id IN (
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_profiles_cnt <> 0 OR v_ranks_cnt <> 0 THEN
    RAISE EXCEPTION 'FALLO TEST 2: auth.uid() NULL vio filas (profiles=%, ranks=%)', v_profiles_cnt, v_ranks_cnt;
  END IF;
  RAISE NOTICE 'PASÓ TEST 2: auth.uid() NULL ve 0 filas en profiles y athlete_ranks';
END $$;

-- ── TEST 3: ATLETA A VE SOLO SU PERFIL + SU COACH (COACH 1) Y SOLO SU RANK ───
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_ids UUID[];
  v_rank_ids UUID[];
BEGIN
  SELECT array_agg(id ORDER BY id) INTO v_ids
  FROM public.profiles
  WHERE id IN (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-222222222222',
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_ids IS DISTINCT FROM ARRAY[
    '11111111-1111-4111-8111-111111111111'::UUID,
    '22222222-2222-4222-8222-111111111111'::UUID
  ] THEN
    RAISE EXCEPTION 'FALLO TEST 3a: Atleta A vio perfiles inesperados: %', v_ids;
  END IF;

  SELECT array_agg(client_id ORDER BY client_id) INTO v_rank_ids
  FROM public.athlete_ranks
  WHERE client_id IN (
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_rank_ids IS DISTINCT FROM ARRAY['22222222-2222-4222-8222-111111111111'::UUID] THEN
    RAISE EXCEPTION 'FALLO TEST 3b: Atleta A vio ranks inesperados: %', v_rank_ids;
  END IF;

  RAISE NOTICE 'PASÓ TEST 3: Atleta A solo ve su perfil, el de Coach 1 y su propio rank';
END $$;

-- ── TEST 4: ATLETA C (coach_id NULL) SOLO SE VE A SÍ MISMO ───────────────────
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-333333333333","role":"authenticated"}', true);

DO $$
DECLARE
  v_ids UUID[];
BEGIN
  SELECT array_agg(id ORDER BY id) INTO v_ids
  FROM public.profiles
  WHERE id IN (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-222222222222',
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_ids IS DISTINCT FROM ARRAY['22222222-2222-4222-8222-333333333333'::UUID] THEN
    RAISE EXCEPTION 'FALLO TEST 4: Atleta C (sin coach) vio perfiles inesperados: %', v_ids;
  END IF;
  RAISE NOTICE 'PASÓ TEST 4: Atleta C sin coach_id solo ve su propio perfil';
END $$;

-- ── TEST 5: COACH 1 SOLO VE SU PERFIL + ATLETA A, Y SOLO EL RANK DE ATLETA A ─
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_ids UUID[];
  v_rank_ids UUID[];
BEGIN
  SELECT array_agg(id ORDER BY id) INTO v_ids
  FROM public.profiles
  WHERE id IN (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-222222222222',
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_ids IS DISTINCT FROM ARRAY[
    '11111111-1111-4111-8111-111111111111'::UUID,
    '22222222-2222-4222-8222-111111111111'::UUID
  ] THEN
    RAISE EXCEPTION 'FALLO TEST 5a: Coach 1 vio perfiles inesperados: %', v_ids;
  END IF;

  SELECT array_agg(client_id ORDER BY client_id) INTO v_rank_ids
  FROM public.athlete_ranks
  WHERE client_id IN (
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_rank_ids IS DISTINCT FROM ARRAY['22222222-2222-4222-8222-111111111111'::UUID] THEN
    RAISE EXCEPTION 'FALLO TEST 5b: Coach 1 vio ranks de atletas ajenos: %', v_rank_ids;
  END IF;

  RAISE NOTICE 'PASÓ TEST 5: Coach 1 solo ve su perfil, Atleta A y el rank de Atleta A (no ve Coach 2 ni Atleta B/C)';
END $$;

-- ── TEST 6: COACH 2 SOLO VE EL RANK DE ATLETA B (NO EL DE ATLETA A NI C) ─────
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-222222222222","role":"authenticated"}', true);

DO $$
DECLARE
  v_rank_ids UUID[];
BEGIN
  SELECT array_agg(client_id ORDER BY client_id) INTO v_rank_ids
  FROM public.athlete_ranks
  WHERE client_id IN (
    '22222222-2222-4222-8222-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-333333333333'
  );

  IF v_rank_ids IS DISTINCT FROM ARRAY['22222222-2222-4222-8222-222222222222'::UUID] THEN
    RAISE EXCEPTION 'FALLO TEST 6: Coach 2 vio ranks inesperados: %', v_rank_ids;
  END IF;

  RAISE NOTICE 'PASÓ TEST 6: Coach 2 solo ve el rank de Atleta B';
END $$;

ROLLBACK;

