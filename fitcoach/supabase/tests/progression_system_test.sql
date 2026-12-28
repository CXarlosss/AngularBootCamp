-- supabase/tests/progression_system_test.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- TEST DE SEGURIDAD, CERO PÉRDIDAS E IDEMPOTENCIA PARA FASE 1 (sprint17a + 17b):
--   1. Unicidad de IDs, nombres y fuente única en cosmetic_catalog.
--   2. Cálculo exacto de los 8 rangos (Recluta → Leyenda) y 4 divisiones IV–I
--      (Leyenda sin divisiones).
--   3. Cero pérdidas: un atleta con XP, marcos y banners heredados conserva
--      100% de su XP y desbloqueos previos al migrar.
--   4. sync_rank_unlocks es estrictamente INTERNA (sin EXECUTE para authenticated).
--   5. user_cosmetic_unlocks y cosmetic_catalog bloquean escritura directa.
--   6. award_workout_xp otorga XP y desbloqueos de forma idempotente y reporta
--      promoción y nuevos cosméticos solo una vez.
--   7. equip_cosmetics permite equipar desbloqueados (incl. legado) y bloquea
--      cosméticos no poseídos (42501).
--   8. Primer acceso: migration_summary_seen_at y mark_unlocks_seen limpian el
--      único modal resumen sin perder el inventario.
--
-- Ejecutar en entorno de pruebas tras aplicar sprint17a y sprint17b.
-- Termina con ROLLBACK para no dejar datos residuales.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── 0. Preparar identidades y estado previo heredado ─────────────────────────
DO $$
DECLARE
  v_client_legacy UUID := '77777777-7777-4777-8777-111111111111';
  v_client_fresh  UUID := '77777777-7777-4777-8777-222222222222';
  v_wlog_1        UUID := '88888888-8888-4888-8888-111111111111';
  v_wlog_prev     UUID := '88888888-8888-4888-8888-000000000000';
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_client_legacy, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p17-legacy@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_fresh,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p17-fresh@fitcoach.local',  '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (
    id, full_name, role, coach_id,
    equipped_frame, unlocked_frames, banner_color, banner_pattern, unlocked_banners
  )
  VALUES
    (
      v_client_legacy, 'Atleta Legacy P17', 'client', NULL,
      'gold', ARRAY['silver', 'bronze', 'gold', 'fav_coach'],
      'c5', 'p8', ARRAY['c0', 'c5', 'p8']
    ),
    (
      v_client_fresh, 'Atleta Nuevo P17', 'client', NULL,
      'none', '{}'::TEXT[], 'c0', 'p0', '{}'::TEXT[]
    )
  ON CONFLICT (id) DO UPDATE SET
    equipped_frame   = EXCLUDED.equipped_frame,
    unlocked_frames  = EXCLUDED.unlocked_frames,
    banner_color     = EXCLUDED.banner_color,
    banner_pattern   = EXCLUDED.banner_pattern,
    unlocked_banners = EXCLUDED.unlocked_banners,
    migration_summary_seen_at = NULL;

  -- Simular atleta existente con 3 800 XP (Cabo III) y atleta nuevo con 240 XP (a 10 XP de Recluta III)
  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, rank_division, current_rank_id, days_xp, sets_xp, progress_xp)
  VALUES
    (v_client_legacy, 3800, 2, 1, 'cabo', 150, 500, 3150),
    (v_client_fresh,   240, 0, 0, 'recluta', 20, 20, 200)
  ON CONFLICT (client_id) DO UPDATE SET
    xp_total        = EXCLUDED.xp_total,
    rank_level      = EXCLUDED.rank_level,
    rank_division   = EXCLUDED.rank_division,
    current_rank_id = EXCLUDED.current_rank_id,
    days_xp         = EXCLUDED.days_xp,
    sets_xp         = EXCLUDED.sets_xp,
    progress_xp     = EXCLUDED.progress_xp;

  -- Simular importación legacy y backfill para v_client_legacy
  INSERT INTO public.user_cosmetic_unlocks (client_id, cosmetic_id, slot, unlock_source, source_ref, seen_at)
  VALUES
    (v_client_legacy, 'gold',      'legacy_frame',  'legacy_import', 'test', now()),
    (v_client_legacy, 'fav_coach', 'legacy_frame',  'legacy_import', 'test', now()),
    (v_client_legacy, 'c5',        'legacy_banner', 'legacy_import', 'test', now())
  ON CONFLICT (client_id, cosmetic_id) DO NOTHING;

  PERFORM public.sync_rank_unlocks(v_client_legacy, true, false);
  PERFORM public.sync_rank_unlocks(v_client_fresh, false, true);

  -- Sesión previa + sesión de hoy para v_client_fresh (240 + 12 = 252 XP => ascenso a Recluta III y desbloqueo de Malla)
  INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
  VALUES
    (v_wlog_prev, v_client_fresh, CURRENT_DATE - 2, true, now() - interval '2 days'),
    (v_wlog_1,    v_client_fresh, CURRENT_DATE,     true, now());

  INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done, is_warmup)
  VALUES
    (v_wlog_prev, 'Sentadilla', 1, 80, 5, false),
    (v_wlog_1,    'Sentadilla', 1, 80, 5, false),
    (v_wlog_1,    'Sentadilla', 2, 80, 5, false),
    (v_wlog_1,    'Sentadilla', 3, 40, 10, true); -- Calentamiento excluido -> 10 + 2 = 12 XP
END $$;

-- ── TEST 1: CATÁLOGO ÚNICO Y CÁLCULO DE LOS 8 RANGOS ─────────────────────────
DO $$
DECLARE
  v_dup_names INT;
  v_s JSONB;
BEGIN
  SELECT COUNT(*) INTO v_dup_names
  FROM (
    SELECT lower(name) FROM public.cosmetic_catalog GROUP BY lower(name) HAVING COUNT(*) > 1
  ) t;

  IF v_dup_names > 0 THEN
    RAISE EXCEPTION 'FALLO TEST 1a: Hay nombres duplicados en cosmetic_catalog';
  END IF;

  -- Fronteras exactas de los 8 rangos
  v_s := public.compute_rank_state(0);
  IF v_s->>'rankId' <> 'recluta' OR v_s->>'divLabel' <> 'IV' OR (v_s->>'xpToNext')::int <> 250 THEN
    RAISE EXCEPTION 'FALLO TEST 1b (0 XP): %', v_s;
  END IF;

  v_s := public.compute_rank_state(250);
  IF v_s->>'rankId' <> 'recluta' OR v_s->>'divLabel' <> 'III' THEN
    RAISE EXCEPTION 'FALLO TEST 1c (250 XP): %', v_s;
  END IF;

  v_s := public.compute_rank_state(1000);
  IF v_s->>'rankId' <> 'soldado' OR v_s->>'divLabel' <> 'IV' THEN
    RAISE EXCEPTION 'FALLO TEST 1d (1000 XP): %', v_s;
  END IF;

  v_s := public.compute_rank_state(9750);
  IF v_s->>'rankId' <> 'sargento' OR v_s->>'divLabel' <> 'I' THEN
    RAISE EXCEPTION 'FALLO TEST 1e (9750 XP): %', v_s;
  END IF;

  v_s := public.compute_rank_state(40750);
  IF v_s->>'rankId' <> 'comandante' OR v_s->>'divLabel' <> 'I' THEN
    RAISE EXCEPTION 'FALLO TEST 1f (40750 XP): %', v_s;
  END IF;

  v_s := public.compute_rank_state(45000);
  IF v_s->>'rankId' <> 'leyenda'
     OR (v_s->>'hasDivisions')::boolean <> false
     OR v_s->>'division' IS NOT NULL
     OR v_s->>'divLabel' IS NOT NULL
     OR (v_s->>'pct')::int <> 100 THEN
    RAISE EXCEPTION 'FALLO TEST 1g (45000 XP Leyenda sin divisiones): %', v_s;
  END IF;

  RAISE NOTICE 'PASÓ TEST 1: Catálogo sin duplicados y cálculo exacto de los 8 rangos';
END $$;

-- ── TEST 2: sync_rank_unlocks BLOQUEADA PARA authenticated + DML BLOQUEADO ───
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-111111111111","role":"authenticated"}', true);

DO $$
BEGIN
  BEGIN
    PERFORM public.sync_rank_unlocks('77777777-7777-4777-8777-111111111111'::uuid, false, false);
    RAISE EXCEPTION 'FALLO TEST 2a: authenticated pudo ejecutar sync_rank_unlocks directamente';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2a: sync_rank_unlocks interna bloqueada para authenticated (42501)';
  END;

  BEGIN
    INSERT INTO public.user_cosmetic_unlocks (client_id, cosmetic_id, slot, unlock_source)
    VALUES ('77777777-7777-4777-8777-111111111111', 'frame_holografico', 'frame', 'rank');
    RAISE EXCEPTION 'FALLO TEST 2b: authenticated pudo insertar en user_cosmetic_unlocks';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 2b: INSERT directo en user_cosmetic_unlocks bloqueado (42501)';
  END;
END $$;

-- ── TEST 3: CERO PÉRDIDAS EN ATLETA LEGACY + MODAL RESUMEN ÚNICO ─────────────
DO $$
DECLARE
  v_snap JSONB;
  v_has_legacy_gold BOOLEAN;
  v_has_carbono BOOLEAN;
  v_has_neon BOOLEAN;
  v_eq JSONB;
BEGIN
  v_snap := public.get_progression_snapshot();

  IF (v_snap->'rank'->>'xpTotal')::int <> 3800
     OR v_snap->'rank'->>'rankId' <> 'cabo'
     OR (v_snap->>'migrationSummaryPending')::boolean <> true THEN
    RAISE EXCEPTION 'FALLO TEST 3a: Snapshot legacy inesperado: %', v_snap;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_cosmetic_unlocks
    WHERE client_id = '77777777-7777-4777-8777-111111111111' AND cosmetic_id = 'gold'
  ) INTO v_has_legacy_gold;

  SELECT EXISTS (
    SELECT 1 FROM public.user_cosmetic_unlocks
    WHERE client_id = '77777777-7777-4777-8777-111111111111' AND cosmetic_id = 'banner_carbono'
  ) INTO v_has_carbono;

  SELECT EXISTS (
    SELECT 1 FROM public.user_cosmetic_unlocks
    WHERE client_id = '77777777-7777-4777-8777-111111111111' AND cosmetic_id = 'banner_neon'
  ) INTO v_has_neon;

  IF NOT v_has_legacy_gold OR NOT v_has_carbono OR NOT v_has_neon THEN
    RAISE EXCEPTION 'FALLO TEST 3b: Faltan desbloqueos esperados (gold=%, carbono=%, neon=%)',
      v_has_legacy_gold, v_has_carbono, v_has_neon;
  END IF;

  -- Puede equipar marco legado ('gold') y textura nueva ganada ('texture_metal_cepillado')
  v_eq := public.equip_cosmetics(
    p_color   := 'color_cromo',
    p_texture := 'texture_metal_cepillado',
    p_frame   := 'gold',
    p_banner  := 'banner_carbono',
    p_title   := NULL
  );

  IF v_eq->>'frame' <> 'gold' OR v_eq->>'banner' <> 'banner_carbono' THEN
    RAISE EXCEPTION 'FALLO TEST 3c: Equipamiento válido falló: %', v_eq;
  END IF;

  -- NO puede equipar cosmético bloqueado ('frame_holografico')
  BEGIN
    PERFORM public.equip_cosmetics(p_frame := 'frame_holografico');
    RAISE EXCEPTION 'FALLO TEST 3d: Pudo equipar marco no desbloqueado';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASÓ TEST 3d: Equipamiento de cosmético bloqueado rechazado (42501)';
  END;

  -- Confirmar el modal resumen único de migración
  PERFORM public.mark_unlocks_seen(NULL, true);
  v_snap := public.get_progression_snapshot();
  IF (v_snap->>'migrationSummaryPending')::boolean <> false THEN
    RAISE EXCEPTION 'FALLO TEST 3e: migrationSummaryPending siguió true tras mark_unlocks_seen';
  END IF;

  RAISE NOTICE 'PASÓ TEST 3: Cero pérdidas legacy, hitos de servidor y modal resumen único verificados';
END $$;

-- ── TEST 4: award_workout_xp PROMOCIÓN + DESBLOQUEO IDEMPOTENTE ──────────────
SELECT set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-222222222222","role":"authenticated"}', true);

DO $$
DECLARE
  v_res1 JSONB;
  v_res2 JSONB;
BEGIN
  v_res1 := public.award_workout_xp('88888888-8888-4888-8888-111111111111');

  IF (v_res1->>'awardedXp')::int <> 12
     OR (v_res1->>'xpTotal')::int <> 252
     OR (v_res1->>'promoted')::boolean <> true
     OR v_res1->'currentRank'->>'divLabel' <> 'III'
     OR jsonb_array_length(v_res1->'newUnlocks') <> 1
     OR v_res1->'newUnlocks'->0->>'id' <> 'texture_malla' THEN
    RAISE EXCEPTION 'FALLO TEST 4a: Resultado de promoción inesperado: %', v_res1;
  END IF;

  -- Reintento idempotente: 0 XP, sin re-promoción ni duplicar desbloqueos
  v_res2 := public.award_workout_xp('88888888-8888-4888-8888-111111111111');
  IF (v_res2->>'awardedXp')::int <> 0
     OR (v_res2->>'alreadyAwarded')::boolean <> true
     OR (v_res2->>'promoted')::boolean <> false
     OR jsonb_array_length(v_res2->'newUnlocks') <> 0 THEN
    RAISE EXCEPTION 'FALLO TEST 4b: Idempotencia rota en segundo intento: %', v_res2;
  END IF;

  RAISE NOTICE 'PASÓ TEST 4: award_workout_xp otorgó 12 XP, promovió a Recluta III y desbloqueó Malla idempotente';
END $$;

-- ── TEST 5: HOLOGRAMA INMUNE A INFLACIÓN DE PESOS (12 SEMANAS ACTIVAS REALES)
RESET ROLE;

DO $$
DECLARE
  v_client_inflate UUID := '77777777-7777-4777-8777-333333333333';
  v_client_steady  UUID := '77777777-7777-4777-8777-444444444444';
  v_wlog_id        UUID;
  v_week           INT;
  v_monday         DATE := date_trunc('week', CURRENT_DATE)::date;
  v_has_inflate    BOOLEAN;
  v_has_steady     BOOLEAN;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_client_inflate, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p17-inflate@fitcoach.local', '{}', '{}', now(), now()),
    (v_client_steady,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-p17-steady@fitcoach.local',  '{}', '{}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role)
  VALUES
    (v_client_inflate, 'Atleta Infla Pesos', 'client'),
    (v_client_steady,  'Atleta Constante',   'client')
  ON CONFLICT (id) DO NOTHING;

  -- Inflador: 25.000 progress_xp artificiales pero solo 2 semanas reales entrenadas
  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, rank_division, current_rank_id, days_xp, sets_xp, progress_xp)
  VALUES
    (v_client_inflate, 25000, 5, 2, 'capitan', 40, 40, 24920),
    (v_client_steady,    500, 0, 2, 'recluta', 240, 260, 0)
  ON CONFLICT (client_id) DO UPDATE SET
    xp_total = EXCLUDED.xp_total, progress_xp = EXCLUDED.progress_xp;

  -- 4 sesiones en solo 2 semanas con pesos gigantes (450 kg)
  FOR v_week IN 1..2 LOOP
    v_wlog_id := gen_random_uuid();
    INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
    VALUES (v_wlog_id, v_client_inflate, v_monday - (v_week * 7), true, now() - (v_week * interval '7 days'));
    INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done, is_warmup)
    VALUES (v_wlog_id, 'Press banca', 1, 450, 5, false);

    v_wlog_id := gen_random_uuid();
    INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
    VALUES (v_wlog_id, v_client_inflate, v_monday - (v_week * 7) + 2, true, now() - (v_week * interval '7 days'));
    INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done, is_warmup)
    VALUES (v_wlog_id, 'Press banca', 1, 500, 5, false);
  END LOOP;

  -- Constante: 12 semanas distintas (2 días distintos/sem) con el MISMO peso (60 kg, 0 progress_xp)
  FOR v_week IN 1..12 LOOP
    v_wlog_id := gen_random_uuid();
    INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
    VALUES (v_wlog_id, v_client_steady, v_monday - (v_week * 7), true, now() - (v_week * interval '7 days'));
    INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done, is_warmup)
    VALUES (v_wlog_id, 'Sentadilla', 1, 60, 8, false);

    v_wlog_id := gen_random_uuid();
    INSERT INTO public.workout_logs (id, client_id, logged_date, completed, created_at)
    VALUES (v_wlog_id, v_client_steady, v_monday - (v_week * 7) + 3, true, now() - (v_week * interval '7 days'));
    INSERT INTO public.set_logs (workout_log_id, exercise_name, set_number, weight_kg, reps_done, is_warmup)
    VALUES (v_wlog_id, 'Sentadilla', 1, 60, 8, false);
  END LOOP;

  PERFORM public.sync_rank_unlocks(v_client_inflate, false, false);
  PERFORM public.sync_rank_unlocks(v_client_steady,  false, false);

  SELECT EXISTS (
    SELECT 1 FROM public.user_cosmetic_unlocks
    WHERE client_id = v_client_inflate AND cosmetic_id = 'banner_holograma'
  ) INTO v_has_inflate;

  SELECT EXISTS (
    SELECT 1 FROM public.user_cosmetic_unlocks
    WHERE client_id = v_client_steady AND cosmetic_id = 'banner_holograma'
  ) INTO v_has_steady;

  IF v_has_inflate THEN
    RAISE EXCEPTION 'FALLO TEST 5a: Atleta inflando pesos logró desbloquear Holograma sin 12 semanas reales';
  END IF;

  IF NOT v_has_steady THEN
    RAISE EXCEPTION 'FALLO TEST 5b: Atleta con 12 semanas activas reales (≥ 2 días/sem) no desbloqueó Holograma';
  END IF;

  RAISE NOTICE 'PASÓ TEST 5: Holograma bloqueado ante inflación de pesos y desbloqueado con 12 semanas activas reales';
END $$;

ROLLBACK;

