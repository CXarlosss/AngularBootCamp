-- supabase/migrations/sprint13a_immutable_workout_history_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 2 · PASO 2A (HISTORIAL INMUTABLE — ADITIVO Y COMPATIBLE CON PWAs VIEJAS):
--
-- Objetivo:
--   Que editar o borrar una rutina, un día o un ejercicio NUNCA falle por clave
--   foránea, NUNCA borre en cascada sesiones pasadas y NUNCA altere lo que el
--   entrenador había prescrito aquel día.
--
-- Cambios:
--   1. Añade columnas de snapshot (todas NULLABLE):
--      - workout_logs: routine_name_snapshot, day_label_snapshot, day_number_snapshot
--      - set_logs: prescribed_sets, prescribed_reps, prescribed_weight_kg
--   2. Backfill inmediato de los workout_logs y set_logs existentes antes de
--      tocar ninguna FK o de que se editen/borren rutinas.
--   3. Asegura columnas nullable y limpia referencias huérfanas previas antes de
--      reemplazar las FKs por ON DELETE SET NULL:
--      - workout_logs.assigned_routine_id -> assigned_routines(id) ON DELETE SET NULL
--      - workout_logs.day_id              -> routine_days(id)      ON DELETE SET NULL
--      - set_logs.exercise_id             -> routine_exercises(id) ON DELETE SET NULL
--      (NO toca workout_logs.client_id ni set_logs.workout_log_id.)
--   4. Triggers BEFORE INSERT OR UPDATE ligeros que rellenan snapshots faltantes
--      para PWAs antiguas en caché y protegen snapshots ya congelados frente a
--      sobrescrituras con NULL en reintentos.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Columnas de snapshot (NULLABLE para compatibilidad con PWAs viejas) ───
ALTER TABLE public.workout_logs
  ADD COLUMN IF NOT EXISTS routine_name_snapshot TEXT NULL,
  ADD COLUMN IF NOT EXISTS day_label_snapshot    TEXT NULL,
  ADD COLUMN IF NOT EXISTS day_number_snapshot   INT  NULL;

ALTER TABLE public.set_logs
  ADD COLUMN IF NOT EXISTS prescribed_sets      INT          NULL,
  ADD COLUMN IF NOT EXISTS prescribed_reps      TEXT         NULL,
  ADD COLUMN IF NOT EXISTS prescribed_weight_kg NUMERIC(6,2) NULL;

-- ── 2. Backfill inmediato de sesiones y series existentes ────────────────────
-- 2a. workout_logs desde assigned_routines -> routines
UPDATE public.workout_logs wl
   SET routine_name_snapshot = COALESCE(wl.routine_name_snapshot, r.name)
  FROM public.assigned_routines ar
  JOIN public.routines r ON r.id = ar.routine_id
 WHERE wl.assigned_routine_id = ar.id
   AND wl.routine_name_snapshot IS NULL;

-- 2b. workout_logs desde routine_days (label, day_number y fallback de routine_name)
UPDATE public.workout_logs wl
   SET day_label_snapshot    = COALESCE(wl.day_label_snapshot, NULLIF(trim(rd.label), '')),
       day_number_snapshot   = COALESCE(wl.day_number_snapshot, rd.day_number),
       routine_name_snapshot = COALESCE(wl.routine_name_snapshot, r.name)
  FROM public.routine_days rd
  JOIN public.routines r ON r.id = rd.routine_id
 WHERE wl.day_id = rd.id
   AND (
     wl.day_label_snapshot IS NULL
     OR wl.day_number_snapshot IS NULL
     OR wl.routine_name_snapshot IS NULL
   );

-- 2c. set_logs desde routine_exercises (prescripción vigente en el momento del backfill)
UPDATE public.set_logs sl
   SET prescribed_sets      = COALESCE(sl.prescribed_sets, re.sets),
       prescribed_reps      = COALESCE(sl.prescribed_reps, re.reps::text),
       prescribed_weight_kg = COALESCE(sl.prescribed_weight_kg, re.target_weight)
  FROM public.routine_exercises re
 WHERE sl.exercise_id = re.id
   AND (
     sl.prescribed_sets IS NULL
     OR sl.prescribed_reps IS NULL
     OR sl.prescribed_weight_kg IS NULL
   );

-- ── 3. Asegurar columnas nullable y limpiar referencias huérfanas previas ────
ALTER TABLE public.workout_logs
  ALTER COLUMN assigned_routine_id DROP NOT NULL,
  ALTER COLUMN day_id DROP NOT NULL;

ALTER TABLE public.set_logs
  ALTER COLUMN exercise_id DROP NOT NULL;

UPDATE public.workout_logs wl
   SET assigned_routine_id = NULL
 WHERE wl.assigned_routine_id IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM public.assigned_routines ar WHERE ar.id = wl.assigned_routine_id
   );

UPDATE public.workout_logs wl
   SET day_id = NULL
 WHERE wl.day_id IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM public.routine_days rd WHERE rd.id = wl.day_id
   );

UPDATE public.set_logs sl
   SET exercise_id = NULL
 WHERE sl.exercise_id IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM public.routine_exercises re WHERE re.id = sl.exercise_id
   );

-- ── 4. Reemplazar FKs por ON DELETE SET NULL (independiente del nombre actual)
DO $$
DECLARE
  v_con RECORD;
BEGIN
  -- 4a. Quitar cualquier FK previa sobre workout_logs(assigned_routine_id) o workout_logs(day_id)
  FOR v_con IN
    SELECT DISTINCT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
    WHERE n.nspname = 'public'
      AND t.relname = 'workout_logs'
      AND c.contype = 'f'
      AND a.attname IN ('assigned_routine_id', 'day_id')
  LOOP
    EXECUTE format('ALTER TABLE public.workout_logs DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;

  -- 4b. Quitar cualquier FK previa sobre set_logs(exercise_id)
  FOR v_con IN
    SELECT DISTINCT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
    WHERE n.nspname = 'public'
      AND t.relname = 'set_logs'
      AND c.contype = 'f'
      AND a.attname = 'exercise_id'
  LOOP
    EXECUTE format('ALTER TABLE public.set_logs DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;
END $$;

ALTER TABLE public.workout_logs
  ADD CONSTRAINT workout_logs_assigned_routine_id_fkey
    FOREIGN KEY (assigned_routine_id)
    REFERENCES public.assigned_routines(id)
    ON DELETE SET NULL,
  ADD CONSTRAINT workout_logs_day_id_fkey
    FOREIGN KEY (day_id)
    REFERENCES public.routine_days(id)
    ON DELETE SET NULL;

ALTER TABLE public.set_logs
  ADD CONSTRAINT set_logs_exercise_id_fkey
    FOREIGN KEY (exercise_id)
    REFERENCES public.routine_exercises(id)
    ON DELETE SET NULL;

-- ── 5. Triggers de protección y auto-relleno para PWAs en caché ──────────────
CREATE OR REPLACE FUNCTION public.preserve_workout_log_snapshots()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_routine_name TEXT;
  v_day_label    TEXT;
  v_day_number   INT;
BEGIN
  -- En UPDATE (p. ej. UPSERT de una PWA antigua), nunca borrar snapshots ya congelados
  IF TG_OP = 'UPDATE' THEN
    NEW.routine_name_snapshot := COALESCE(NEW.routine_name_snapshot, OLD.routine_name_snapshot);
    NEW.day_label_snapshot    := COALESCE(NEW.day_label_snapshot, OLD.day_label_snapshot);
    NEW.day_number_snapshot   := COALESCE(NEW.day_number_snapshot, OLD.day_number_snapshot);
  END IF;

  -- Si aún falta algún snapshot, capturarlo en este instante desde la rutina/día vigente
  IF NEW.day_id IS NOT NULL
     AND (NEW.day_label_snapshot IS NULL OR NEW.day_number_snapshot IS NULL OR NEW.routine_name_snapshot IS NULL) THEN
    SELECT NULLIF(trim(rd.label), ''), rd.day_number, r.name
    INTO v_day_label, v_day_number, v_routine_name
    FROM public.routine_days rd
    JOIN public.routines r ON r.id = rd.routine_id
    WHERE rd.id = NEW.day_id;

    NEW.day_label_snapshot    := COALESCE(NEW.day_label_snapshot, v_day_label);
    NEW.day_number_snapshot   := COALESCE(NEW.day_number_snapshot, v_day_number);
    NEW.routine_name_snapshot := COALESCE(NEW.routine_name_snapshot, v_routine_name);
  END IF;

  IF NEW.assigned_routine_id IS NOT NULL AND NEW.routine_name_snapshot IS NULL THEN
    SELECT r.name
    INTO v_routine_name
    FROM public.assigned_routines ar
    JOIN public.routines r ON r.id = ar.routine_id
    WHERE ar.id = NEW.assigned_routine_id;

    NEW.routine_name_snapshot := COALESCE(NEW.routine_name_snapshot, v_routine_name);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_preserve_workout_log_snapshots ON public.workout_logs;
CREATE TRIGGER trg_preserve_workout_log_snapshots
  BEFORE INSERT OR UPDATE ON public.workout_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.preserve_workout_log_snapshots();

CREATE OR REPLACE FUNCTION public.preserve_set_log_snapshots()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sets          INT;
  v_reps          TEXT;
  v_target_weight NUMERIC(6,2);
  v_catalog_id    UUID;
BEGIN
  -- En UPDATE (p. ej. UPSERT de una PWA antigua), nunca borrar snapshots ya congelados
  IF TG_OP = 'UPDATE' THEN
    NEW.prescribed_sets      := COALESCE(NEW.prescribed_sets, OLD.prescribed_sets);
    NEW.prescribed_reps      := COALESCE(NEW.prescribed_reps, OLD.prescribed_reps);
    NEW.prescribed_weight_kg := COALESCE(NEW.prescribed_weight_kg, OLD.prescribed_weight_kg);
    NEW.catalog_exercise_id  := COALESCE(NEW.catalog_exercise_id, OLD.catalog_exercise_id);
  END IF;

  IF NEW.exercise_id IS NOT NULL
     AND (
       NEW.prescribed_sets IS NULL
       OR NEW.prescribed_reps IS NULL
       OR NEW.prescribed_weight_kg IS NULL
       OR NEW.catalog_exercise_id IS NULL
     ) THEN
    SELECT re.sets, re.reps::text, re.target_weight, re.catalog_exercise_id
    INTO v_sets, v_reps, v_target_weight, v_catalog_id
    FROM public.routine_exercises re
    WHERE re.id = NEW.exercise_id;

    NEW.prescribed_sets      := COALESCE(NEW.prescribed_sets, v_sets);
    NEW.prescribed_reps      := COALESCE(NEW.prescribed_reps, v_reps);
    NEW.prescribed_weight_kg := COALESCE(NEW.prescribed_weight_kg, v_target_weight);
    NEW.catalog_exercise_id  := COALESCE(NEW.catalog_exercise_id, v_catalog_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_preserve_set_log_snapshots ON public.set_logs;
CREATE TRIGGER trg_preserve_set_log_snapshots
  BEFORE INSERT OR UPDATE ON public.set_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.preserve_set_log_snapshots();

-- ── 6. Actualizar get_client_progress_snapshot para usar catalog_exercise_id y day_label_snapshot ──
CREATE OR REPLACE FUNCTION public.get_client_progress_snapshot(target_client_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSONB;
  coach UUID;
BEGIN
  -- Validación de ownership (con exclusión existente conservada)
  IF target_client_id = 'f4796979-a7ad-49dd-80df-8bfe66423a9d' THEN
    RETURN NULL;
  END IF;

  SELECT coach_id INTO coach
  FROM public.profiles
  WHERE id = target_client_id;

  IF coach IS NULL OR coach != auth.uid() THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'profile', (
      SELECT jsonb_build_object(
        'id', p.id,
        'full_name', p.full_name,
        'rank', ar.rank_level,
        'xp', ar.xp_total
      )
      FROM public.profiles p
      LEFT JOIN public.athlete_ranks ar ON ar.client_id = p.id
      WHERE p.id = target_client_id
    ),
    'adherence', (
      SELECT jsonb_agg(jsonb_build_object(
        'week', w.week_start,
        'planned', w.planned_days,
        'completed', w.completed_days,
        'rate', CASE WHEN w.planned_days > 0
                THEN round((w.completed_days::numeric / w.planned_days) * 100, 1)
                ELSE 0 END
      ) ORDER BY w.week_start DESC)
      FROM (
        SELECT
          date_trunc('week', wl.logged_date) AS week_start,
          COUNT(*) AS planned_days,
          COUNT(*) FILTER (WHERE wl.completed = true) AS completed_days
        FROM public.workout_logs wl
        WHERE wl.client_id = target_client_id
          AND wl.logged_date >= now() - interval '8 weeks'
        GROUP BY date_trunc('week', wl.logged_date)
      ) w
    ),
    'recent_prs', (
      SELECT jsonb_agg(jsonb_build_object(
        'exercise', exercise_name,
        'weight', max_weight,
        'date', achieved_at
      ) ORDER BY achieved_at DESC)
      FROM (
        SELECT
          COALESCE(
            MAX(ec.name),
            (ARRAY_AGG(sl.exercise_name ORDER BY sl.completed_at DESC NULLS LAST))[1]
          ) AS exercise_name,
          MAX(sl.weight_kg) AS max_weight,
          MAX(sl.completed_at) AS achieved_at
        FROM public.set_logs sl
        JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
        LEFT JOIN public.exercise_catalog ec ON ec.id = sl.catalog_exercise_id
        WHERE wl.client_id = target_client_id
          AND sl.completed_at >= now() - interval '14 days'
        GROUP BY COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name))
      ) prs
    ),
    'volume_trend', (
      SELECT jsonb_agg(jsonb_build_object(
        'week', week_start,
        'total_volume', total_vol
      ) ORDER BY week_start DESC)
      FROM (
        SELECT
          date_trunc('week', wl.logged_date) AS week_start,
          SUM(sl.weight_kg * sl.reps_done) AS total_vol
        FROM public.workout_logs wl
        JOIN public.set_logs sl ON sl.workout_log_id = wl.id
        WHERE wl.client_id = target_client_id
          AND wl.logged_date >= now() - interval '8 weeks'
        GROUP BY date_trunc('week', wl.logged_date)
      ) vol
    ),
    'last_workout', (
      SELECT jsonb_build_object(
        'date', wl.logged_date,
        'day_name', COALESCE(wl.day_label_snapshot, rd.label, 'Entrenamiento'),
        'routine_name', COALESCE(wl.routine_name_snapshot, 'Entrenamiento'),
        'completed', wl.completed
      )
      FROM public.workout_logs wl
      LEFT JOIN public.routine_days rd ON rd.id = wl.day_id
      WHERE wl.client_id = target_client_id
      ORDER BY wl.logged_date DESC, wl.created_at DESC
      LIMIT 1
    ),
    'photos_index', (
      SELECT jsonb_agg(jsonb_build_object(
        'id', id,
        'storage_path', storage_path,
        'taken_date', taken_date
      ) ORDER BY taken_date DESC)
      FROM public.progress_photos
      WHERE client_id = target_client_id
    )
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_client_progress_snapshot(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_client_progress_snapshot(UUID) TO authenticated;

