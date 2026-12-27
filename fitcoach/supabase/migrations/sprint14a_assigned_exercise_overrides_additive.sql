-- supabase/migrations/sprint14a_assigned_exercise_overrides_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 2 · PASO 3 (PERSONALIZACIÓN POR CLIENTE — ADITIVO, CERO DOWNTIME):
--
-- Objetivo:
--   Permitir que dos atletas que comparten la misma plantilla de rutina tengan
--   distinto target_weight, sets, reps (incluyendo rangos como '8-10'),
--   rest_seconds, target_rpe, target_rir o notes sin pisarse ni mutar la
--   plantilla base.
--
-- Reglas clave:
--   1. UNIQUE (assigned_routine_id, routine_exercise_id) con ON DELETE CASCADE
--      en ambas FKs (borrar asignación o ejercicio limpia el override sin
--      tocar el historial inmutable de set_logs).
--   2. Solo deltas: todas las columnas de prescripción son NULLABLE; el valor
--      efectivo se resuelve siempre con COALESCE(override.col, template.col).
--   3. RLS estricto:
--      - SELECT: cliente dueño de assigned_routine_id o coach propietario.
--      - INSERT / UPDATE / DELETE: exclusivamente el coach propietario
--        (y garantizando que routine_exercise_id pertenece a la misma rutina
--        que assigned_routine_id).
--   4. Conexión con snapshots de Paso 2: actualiza preserve_set_log_snapshots()
--      para que incluso PWAs antiguas congelen en set_logs la prescripción
--      efectiva (COALESCE(override, template)).
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Tabla public.assigned_exercise_overrides ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.assigned_exercise_overrides (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assigned_routine_id UUID NOT NULL REFERENCES public.assigned_routines(id) ON DELETE CASCADE,
  routine_exercise_id UUID NOT NULL REFERENCES public.routine_exercises(id) ON DELETE CASCADE,

  -- Solo deltas (NULL = hereda el valor de la plantilla routine_exercises)
  sets                INT          NULL CHECK (sets IS NULL OR sets >= 1),
  reps                TEXT         NULL CHECK (reps IS NULL OR length(trim(reps)) > 0),
  target_weight       NUMERIC(6,2) NULL CHECK (target_weight IS NULL OR target_weight >= 0),
  rest_seconds        INT          NULL CHECK (rest_seconds IS NULL OR rest_seconds >= 0),
  target_rpe          NUMERIC(3,1) NULL CHECK (target_rpe IS NULL OR (target_rpe >= 1 AND target_rpe <= 10)),
  target_rir          INT          NULL CHECK (target_rir IS NULL OR (target_rir >= 0 AND target_rir <= 10)),
  notes               TEXT         NULL,

  created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),

  CONSTRAINT uq_assigned_exercise_override UNIQUE (assigned_routine_id, routine_exercise_id)
);

CREATE INDEX IF NOT EXISTS idx_assigned_overrides_assigned_routine
  ON public.assigned_exercise_overrides (assigned_routine_id);

CREATE INDEX IF NOT EXISTS idx_assigned_overrides_routine_exercise
  ON public.assigned_exercise_overrides (routine_exercise_id);

-- ── 2. Trigger de integridad y updated_at ────────────────────────────────────
-- Garantiza que el ejercicio pertenezca a la misma rutina que la asignación.
CREATE OR REPLACE FUNCTION public.validate_assigned_exercise_override()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_matches_routine BOOLEAN := false;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.assigned_routines ar
    JOIN public.routine_days rd ON rd.routine_id = ar.routine_id
    JOIN public.routine_exercises re ON re.day_id = rd.id
    WHERE ar.id = NEW.assigned_routine_id
      AND re.id = NEW.routine_exercise_id
  ) INTO v_matches_routine;

  IF NOT v_matches_routine THEN
    RAISE EXCEPTION 'El ejercicio no pertenece a la rutina asignada'
      USING ERRCODE = '23514';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_assigned_exercise_override ON public.assigned_exercise_overrides;
CREATE TRIGGER trg_validate_assigned_exercise_override
  BEFORE INSERT OR UPDATE ON public.assigned_exercise_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_assigned_exercise_override();

-- ── 3. RLS estricto ──────────────────────────────────────────────────────────
ALTER TABLE public.assigned_exercise_overrides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.assigned_exercise_overrides FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assigned_exercise_overrides TO authenticated;

DROP POLICY IF EXISTS "overrides: select own or coach" ON public.assigned_exercise_overrides;
CREATE POLICY "overrides: select own or coach"
  ON public.assigned_exercise_overrides
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.assigned_routines ar
      JOIN public.routines r ON r.id = ar.routine_id
      WHERE ar.id = public.assigned_exercise_overrides.assigned_routine_id
        AND (
          ar.client_id = auth.uid()
          OR r.coach_id = auth.uid()
        )
    )
  );

DROP POLICY IF EXISTS "overrides: coach insert own" ON public.assigned_exercise_overrides;
CREATE POLICY "overrides: coach insert own"
  ON public.assigned_exercise_overrides
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.assigned_routines ar
      JOIN public.routines r ON r.id = ar.routine_id
      WHERE ar.id = public.assigned_exercise_overrides.assigned_routine_id
        AND r.coach_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "overrides: coach update own" ON public.assigned_exercise_overrides;
CREATE POLICY "overrides: coach update own"
  ON public.assigned_exercise_overrides
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.assigned_routines ar
      JOIN public.routines r ON r.id = ar.routine_id
      WHERE ar.id = public.assigned_exercise_overrides.assigned_routine_id
        AND r.coach_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.assigned_routines ar
      JOIN public.routines r ON r.id = ar.routine_id
      WHERE ar.id = public.assigned_exercise_overrides.assigned_routine_id
        AND r.coach_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "overrides: coach delete own" ON public.assigned_exercise_overrides;
CREATE POLICY "overrides: coach delete own"
  ON public.assigned_exercise_overrides
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.assigned_routines ar
      JOIN public.routines r ON r.id = ar.routine_id
      WHERE ar.id = public.assigned_exercise_overrides.assigned_routine_id
        AND r.coach_id = auth.uid()
    )
  );

-- ── 4. Vista auxiliar de prescripción efectiva (opcional para consultas SQL) ─
CREATE OR REPLACE VIEW public.effective_assigned_exercises
WITH (security_invoker = true) AS
SELECT
  ar.id AS assigned_routine_id,
  ar.client_id,
  ar.routine_id,
  rd.id AS day_id,
  rd.day_number,
  rd.label AS day_label,
  re.id AS routine_exercise_id,
  re.catalog_exercise_id,
  re.exercise_name,
  COALESCE(ov.sets, re.sets) AS effective_sets,
  COALESCE(ov.reps, re.reps::text) AS effective_reps,
  COALESCE(ov.target_weight, re.target_weight) AS effective_target_weight,
  COALESCE(ov.rest_seconds, re.rest_seconds) AS effective_rest_seconds,
  ov.target_rpe,
  ov.target_rir,
  COALESCE(ov.notes, re.notes) AS effective_notes,
  (ov.id IS NOT NULL) AS has_override
FROM public.assigned_routines ar
JOIN public.routine_days rd ON rd.routine_id = ar.routine_id
JOIN public.routine_exercises re ON re.day_id = rd.id
LEFT JOIN public.assigned_exercise_overrides ov
  ON ov.assigned_routine_id = ar.id
 AND ov.routine_exercise_id = re.id;

-- ── 5. Conectar overrides con los snapshots inmutables de set_logs (Paso 2) ──
CREATE OR REPLACE FUNCTION public.preserve_set_log_snapshots()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_assigned_routine_id UUID;
  v_sets                INT;
  v_reps                TEXT;
  v_target_weight       NUMERIC(6,2);
  v_catalog_id          UUID;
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
    SELECT wl.assigned_routine_id
    INTO v_assigned_routine_id
    FROM public.workout_logs wl
    WHERE wl.id = NEW.workout_log_id;

    SELECT
      COALESCE(ov.sets, re.sets),
      COALESCE(ov.reps, re.reps::text),
      COALESCE(ov.target_weight, re.target_weight),
      re.catalog_exercise_id
    INTO v_sets, v_reps, v_target_weight, v_catalog_id
    FROM public.routine_exercises re
    LEFT JOIN public.assigned_exercise_overrides ov
      ON ov.assigned_routine_id = v_assigned_routine_id
     AND ov.routine_exercise_id = re.id
    WHERE re.id = NEW.exercise_id;

    NEW.prescribed_sets      := COALESCE(NEW.prescribed_sets, v_sets);
    NEW.prescribed_reps      := COALESCE(NEW.prescribed_reps, v_reps);
    NEW.prescribed_weight_kg := COALESCE(NEW.prescribed_weight_kg, v_target_weight);
    NEW.catalog_exercise_id  := COALESCE(NEW.catalog_exercise_id, v_catalog_id);
  END IF;

  RETURN NEW;
END;
$$;

