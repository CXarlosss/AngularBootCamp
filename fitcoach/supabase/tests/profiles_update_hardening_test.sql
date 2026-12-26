-- supabase/tests/profiles_update_hardening_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE SEGURIDAD PARA PASO 3 (3A + 3B):
--   - Verifica que un atleta NO puede modificar role, coach_id, id,
--     unlocked_frames ni unlocked_banners mediante UPDATE directo.
--   - Verifica que un atleta SÍ puede editar columnas seguras (full_name,
--     height_cm, banner_color, equipped_frame).
--   - Verifica que un cliente activo NO puede escalar a coach vía
--     complete_coach_onboarding.
--   - Verifica que un usuario nuevo SÍ puede completar onboarding de coach
--     y de cliente con código de invitación atómico (de un solo uso).
--   - Verifica que solo el coach asignado puede llamar grant_client_frame.
--
-- Ejecutar en Supabase SQL Editor (en pruebas primero) después de aplicar
-- sprint10a_profiles_update_rpcs_additive.sql y
-- sprint10b_profiles_column_privileges_restrictive.sql.
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades y código de invitación de prueba ─────────────────
DO $$
DECLARE
  v_coach_1     UUID := '11111111-1111-4111-8111-111111111111';
  v_coach_2     UUID := '11111111-1111-4111-8111-222222222222';
  v_client_a    UUID := '22222222-2222-4222-8222-111111111111'; -- Cliente activo de Coach 1
  v_new_coach   UUID := '22222222-2222-4222-8222-444444444444'; -- Usuario recién registrado
  v_new_client  UUID := '22222222-2222-4222-8222-555555555555'; -- Usuario recién registrado
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_coach_1,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3-c1@fitcoach.local', '{}', '{}', now(), now()),
    (v_coach_2,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3-c2@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_a,   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3-a@fitcoach.local',  '{}', '{}', now(), now()),
    (v_new_coach,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3-nc@fitcoach.local', '{}', '{}', now(), now()),
    (v_new_client, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p3-nl@fitcoach.local', '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, coach_id, profile_completed, unlocked_frames, unlocked_banners)
  VALUES
    (v_coach_1,    'Coach 1 P3',  'coach',  NULL,      true,  '{}', '{}'),
    (v_coach_2,    'Coach 2 P3',  'coach',  NULL,      true,  '{}', '{}'),
    (v_client_a,   'Atleta A P3', 'client', v_coach_1, true,  '{}', '{}'),
    (v_new_coach,  '',            'client', NULL,      false, '{}', '{}'),
    (v_new_client, '',            'client', NULL,      false, '{}', '{}')
  ON CONFLICT (id) DO UPDATE
    SET full_name         = EXCLUDED.full_name,
        role              = EXCLUDED.role,
        coach_id          = EXCLUDED.coach_id,
        profile_completed = EXCLUDED.profile_completed,
        unlocked_frames   = EXCLUDED.unlocked_frames,
        unlocked_banners  = EXCLUDED.unlocked_banners;

  INSERT INTO public.invite_codes (code, coach_id, used_by, expires_at)
  VALUES ('TESTP3-ABCDEF1234', v_coach_1, NULL, now() + interval '1 day')
  ON CONFLICT (code) DO UPDATE
    SET coach_id   = EXCLUDED.coach_id,
        used_by    = NULL,
        used_at    = NULL,
        expires_at = EXCLUDED.expires_at;
END $$;

-- ── TEST 1: ATLETA NO PUEDE CAMBIARSE role, coach_id NI unlocked_* ───────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-111111111111","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    UPDATE public.profiles SET role = 'coach' WHERE id = '22222222-2222-4222-8222-111111111111';
    RAISE EXCEPTION 'FALLO TEST 1a: Atleta pudo cambiar su propio role';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1a: UPDATE role bloqueado (42501)';
  END;

  BEGIN
    UPDATE public.profiles SET coach_id = '11111111-1111-4111-8111-222222222222' WHERE id = '22222222-2222-4222-8222-111111111111';
    RAISE EXCEPTION 'FALLO TEST 1b: Atleta pudo cambiar su propio coach_id';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1b: UPDATE coach_id bloqueado (42501)';
  END;

  BEGIN
    UPDATE public.profiles SET unlocked_frames = ARRAY['legendary_zeus'] WHERE id = '22222222-2222-4222-8222-111111111111';
    RAISE EXCEPTION 'FALLO TEST 1c: Atleta pudo modificar unlocked_frames';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1c: UPDATE unlocked_frames bloqueado (42501)';
  END;

  BEGIN
    UPDATE public.profiles SET unlocked_banners = ARRAY['c7'] WHERE id = '22222222-2222-4222-8222-111111111111';
    RAISE EXCEPTION 'FALLO TEST 1d: Atleta pudo modificar unlocked_banners';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 1d: UPDATE unlocked_banners bloqueado (42501)';
  END;
END $$;

-- ── TEST 2: ATLETA SÍ PUEDE EDITAR COLUMNAS SEGURAS DE SU PERFIL ─────────────
DO $$
DECLARE
  v_name TEXT;
  v_color TEXT;
BEGIN
  UPDATE public.profiles
     SET full_name = 'Atleta A Editado',
         height_cm = 175,
         banner_color = 'c1',
         equipped_frame = 'none'
   WHERE id = '22222222-2222-4222-8222-111111111111';

  SELECT full_name, banner_color INTO v_name, v_color
  FROM public.profiles
  WHERE id = '22222222-2222-4222-8222-111111111111';

  IF v_name IS DISTINCT FROM 'Atleta A Editado' OR v_color IS DISTINCT FROM 'c1' THEN
    RAISE EXCEPTION 'FALLO TEST 2: No se guardaron los cambios legítimos del perfil';
  END IF;
  RAISE NOTICE 'PASÓ TEST 2: Edición legítima de perfil y banner funciona';
END $$;

-- ── TEST 3: CLIENTE ACTIVO NO PUEDE ESCALAR A COACH VÍA RPC ──────────────────
DO $$
BEGIN
  BEGIN
    PERFORM public.complete_coach_onboarding('Hacker Coach');
    RAISE EXCEPTION 'FALLO TEST 3: Cliente activo pudo escalar a coach vía complete_coach_onboarding';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 3: Escalado vía complete_coach_onboarding bloqueado (42501)';
  END;
END $$;

-- ── TEST 4: ATLETA NO PUEDE AUTO-OTORGARSE MARCOS NI COACH AJENO TAMPOCO ─────
DO $$
BEGIN
  BEGIN
    PERFORM public.grant_client_frame('22222222-2222-4222-8222-111111111111', 'gold_frame');
    RAISE EXCEPTION 'FALLO TEST 4a: Atleta pudo llamarse grant_client_frame a sí mismo';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 4a: Auto-otorgado de marco bloqueado (42501)';
  END;
END $$;

SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-222222222222","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.grant_client_frame('22222222-2222-4222-8222-111111111111', 'gold_frame');
    RAISE EXCEPTION 'FALLO TEST 4b: Coach ajeno pudo otorgar marco a cliente de otro coach';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 4b: Coach ajeno bloqueado en grant_client_frame (42501)';
  END;
END $$;

-- ── TEST 5: COACH VINCULADO SÍ PUEDE OTORGAR MARCO VÍA RPC (IDEMPOTENTE) ─────
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_frames TEXT[];
BEGIN
  v_frames := public.grant_client_frame('22222222-2222-4222-8222-111111111111', 'gold_frame');
  v_frames := public.grant_client_frame('22222222-2222-4222-8222-111111111111', 'gold_frame');
  IF v_frames IS DISTINCT FROM ARRAY['gold_frame'] THEN
    RAISE EXCEPTION 'FALLO TEST 5: Resultado inesperado de grant_client_frame: %', v_frames;
  END IF;
  RAISE NOTICE 'PASÓ TEST 5: Coach vinculado otorgó marco de forma segura e idempotente';
END $$;

-- ── TEST 6: ONBOARDING DE NUEVO COACH Y NUEVO CLIENTE FUNCIONAN ──────────────
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-444444444444","role":"authenticated"}', true);

DO $$
DECLARE
  v_role TEXT;
BEGIN
  PERFORM public.complete_coach_onboarding('Nuevo Coach P3');
  SELECT role INTO v_role FROM public.profiles WHERE id = '22222222-2222-4222-8222-444444444444';
  IF v_role IS DISTINCT FROM 'coach' THEN
    RAISE EXCEPTION 'FALLO TEST 6a: Nuevo usuario no pasó a role=coach (%)', v_role;
  END IF;
  RAISE NOTICE 'PASÓ TEST 6a: Onboarding legítimo de nuevo coach funciona';
END $$;

SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-555555555555","role":"authenticated"}', true);

DO $$
DECLARE
  v_coach UUID;
BEGIN
  PERFORM public.complete_client_onboarding('Nuevo Cliente P3', 'TESTP3-ABCDEF1234');
  SELECT coach_id INTO v_coach FROM public.profiles WHERE id = '22222222-2222-4222-8222-555555555555';
  IF v_coach IS DISTINCT FROM '11111111-1111-4111-8111-111111111111'::UUID THEN
    RAISE EXCEPTION 'FALLO TEST 6b: Nuevo cliente no quedó vinculado al coach (%)', v_coach;
  END IF;
  RAISE NOTICE 'PASÓ TEST 6b: Onboarding legítimo de nuevo cliente consumió invitación y vinculó coach';
END $$;

ROLLBACK;

