-- supabase/migrations/sprint12a_exercise_catalog_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 2 · PASO 1A (ADITIVO, EXPAND-AND-CONTRACT — CERO DOWNTIME):
--   1. Helper IMMUTABLE public.normalize_exercise_name(TEXT).
--   2. Tabla híbrida public.exercise_catalog (globales coach_id IS NULL +
--      privados por coach) con unicidad parcial y RLS estricto.
--   3. Semilla inicial de ejercicios canónicos en español con aliases.
--   4. Columnas nullable catalog_exercise_id en routine_exercises y set_logs
--      (ON DELETE SET NULL), manteniendo exercise_name como snapshot de texto.
--   5. Backfill determinista de routine_exercises y set_logs existentes.
--   6. Actualización de award_workout_xp y get_weight_improved_kg para agrupar
--      por COALESCE(catalog_exercise_id::text, normalize_exercise_name(exercise_name)).
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Función de normalización determinista (IMMUTABLE) ─────────────────────
CREATE OR REPLACE FUNCTION public.normalize_exercise_name(p_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(trim(regexp_replace(COALESCE(p_name, ''), '\s+', ' ', 'g')));
$$;

-- ── 2. Tabla public.exercise_catalog ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.exercise_catalog (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id        UUID NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL CHECK (length(trim(name)) > 0),
  normalized_name TEXT GENERATED ALWAYS AS (
    lower(trim(regexp_replace(name, '\s+', ' ', 'g')))
  ) STORED,
  muscle_group    TEXT NULL,
  equipment       TEXT NULL,
  aliases         TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices únicos parciales (evitan duplicados tontos en globales y por coach)
CREATE UNIQUE INDEX IF NOT EXISTS uq_exercise_catalog_global_norm
  ON public.exercise_catalog (normalized_name)
  WHERE coach_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_exercise_catalog_coach_norm
  ON public.exercise_catalog (coach_id, normalized_name)
  WHERE coach_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_exercise_catalog_coach_id
  ON public.exercise_catalog (coach_id);

CREATE INDEX IF NOT EXISTS idx_exercise_catalog_aliases_gin
  ON public.exercise_catalog USING gin (aliases);

-- ── 3. RLS en public.exercise_catalog ────────────────────────────────────────
ALTER TABLE public.exercise_catalog ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.exercise_catalog FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercise_catalog TO authenticated;

DROP POLICY IF EXISTS "exercise_catalog: select visible" ON public.exercise_catalog;
CREATE POLICY "exercise_catalog: select visible"
  ON public.exercise_catalog
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND (
      coach_id IS NULL
      OR coach_id = auth.uid()
      OR coach_id = public.get_my_coach_id()
    )
  );

DROP POLICY IF EXISTS "exercise_catalog: coach insert own" ON public.exercise_catalog;
CREATE POLICY "exercise_catalog: coach insert own"
  ON public.exercise_catalog
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND coach_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'coach'
    )
  );

DROP POLICY IF EXISTS "exercise_catalog: coach update own" ON public.exercise_catalog;
CREATE POLICY "exercise_catalog: coach update own"
  ON public.exercise_catalog
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND coach_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'coach'
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND coach_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'coach'
    )
  );

DROP POLICY IF EXISTS "exercise_catalog: coach delete own" ON public.exercise_catalog;
CREATE POLICY "exercise_catalog: coach delete own"
  ON public.exercise_catalog
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND coach_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'coach'
    )
  );

-- ── 4. Semilla global inicial de ejercicios frecuentes (idempotente) ─────────
INSERT INTO public.exercise_catalog (coach_id, name, muscle_group, equipment, aliases)
VALUES
  -- Pecho
  (NULL, 'Press de banca', 'Pecho', 'Barra', ARRAY['Press banca', 'Press banca plano', 'Press de pecho plano', 'Bench press']),
  (NULL, 'Press de banca con mancuernas', 'Pecho', 'Mancuernas', ARRAY['Press banca mancuernas', 'Press plano con mancuernas']),
  (NULL, 'Press inclinado con barra', 'Pecho', 'Barra', ARRAY['Press inclinado', 'Press banca inclinado']),
  (NULL, 'Press inclinado con mancuernas', 'Pecho', 'Mancuernas', ARRAY['Press de pecho inclinado', 'Press inclinado mancuernas']),
  (NULL, 'Aperturas con mancuernas', 'Pecho', 'Mancuernas', ARRAY['Aperturas pecho', 'Flyes con mancuernas']),
  (NULL, 'Cruces en polea', 'Pecho', 'Polea', ARRAY['Cruces de polea', 'Cable fly', 'Aperturas en polea']),
  (NULL, 'Fondos en paralelas', 'Pecho', 'Peso corporal', ARRAY['Fondos', 'Dips']),
  (NULL, 'Flexiones', 'Pecho', 'Peso corporal', ARRAY['Push ups', 'Lagartijas']),
  -- Espalda
  (NULL, 'Dominadas', 'Espalda', 'Peso corporal', ARRAY['Pull ups', 'Dominadas pronas']),
  (NULL, 'Jalón al pecho', 'Espalda', 'Polea', ARRAY['Jalon al pecho', 'Lat pulldown', 'Jalón polea alta']),
  (NULL, 'Remo con barra', 'Espalda', 'Barra', ARRAY['Remo inclinado con barra', 'Barbell row']),
  (NULL, 'Remo con mancuerna', 'Espalda', 'Mancuernas', ARRAY['Remo a una mano', 'Remo unilateral con mancuerna']),
  (NULL, 'Remo en polea baja', 'Espalda', 'Polea', ARRAY['Remo sentado', 'Remo gironda', 'Seated cable row']),
  (NULL, 'Peso muerto convencional', 'Espalda', 'Barra', ARRAY['Peso muerto', 'Deadlift']),
  (NULL, 'Face pull', 'Espalda', 'Polea', ARRAY['Facepull', 'Tirón a la cara']),
  -- Pierna y glúteo
  (NULL, 'Sentadilla con barra', 'Pierna', 'Barra', ARRAY['Sentadilla', 'Sentadilla libre', 'Back squat', 'Squat']),
  (NULL, 'Sentadilla búlgara', 'Pierna', 'Mancuernas', ARRAY['Sentadilla bulgara', 'Bulgarian split squat']),
  (NULL, 'Prensa de piernas', 'Pierna', 'Máquina', ARRAY['Prensa', 'Prensa inclinada', 'Leg press']),
  (NULL, 'Zancadas', 'Pierna', 'Mancuernas', ARRAY['Estocadas', 'Lunges', 'Zancadas con mancuernas']),
  (NULL, 'Peso muerto rumano', 'Pierna', 'Barra', ARRAY['RDL', 'Peso muerto rumano con barra', 'Peso muerto rumano con mancuernas']),
  (NULL, 'Hip thrust', 'Glúteo', 'Barra', ARRAY['Empuje de cadera', 'Hip thrust con barra']),
  (NULL, 'Extensión de cuádriceps', 'Pierna', 'Máquina', ARRAY['Extension de cuadriceps', 'Extensiones de cuádriceps', 'Leg extension']),
  (NULL, 'Curl femoral tumbado', 'Pierna', 'Máquina', ARRAY['Curl femoral', 'Femoral tumbado', 'Leg curl']),
  (NULL, 'Curl femoral sentado', 'Pierna', 'Máquina', ARRAY['Femoral sentado']),
  (NULL, 'Elevación de talones de pie', 'Pierna', 'Máquina', ARRAY['Gemelos de pie', 'Elevación de gemelos', 'Calf raise']),
  -- Hombro
  (NULL, 'Press militar con barra', 'Hombro', 'Barra', ARRAY['Press militar', 'Press de hombro con barra', 'Overhead press']),
  (NULL, 'Press de hombro con mancuernas', 'Hombro', 'Mancuernas', ARRAY['Press militar con mancuernas', 'Press hombros mancuernas']),
  (NULL, 'Elevaciones laterales', 'Hombro', 'Mancuernas', ARRAY['Elevaciones laterales con mancuernas', 'Lateral raises']),
  (NULL, 'Pájaros con mancuernas', 'Hombro', 'Mancuernas', ARRAY['Elevaciones posteriores', 'Rear delt fly']),
  -- Brazos
  (NULL, 'Curl de bíceps con barra', 'Bíceps', 'Barra', ARRAY['Curl con barra', 'Curl de biceps', 'Curl bíceps']),
  (NULL, 'Curl de bíceps con mancuernas', 'Bíceps', 'Mancuernas', ARRAY['Curl con mancuernas', 'Curl alterno']),
  (NULL, 'Curl martillo', 'Bíceps', 'Mancuernas', ARRAY['Hammer curl', 'Curl martillo con mancuernas']),
  (NULL, 'Extensión de tríceps en polea', 'Tríceps', 'Polea', ARRAY['Extension de triceps en polea', 'Jalón de tríceps', 'Triceps en polea', 'Triceps pushdown']),
  (NULL, 'Press francés', 'Tríceps', 'Barra', ARRAY['Press frances', 'Rompecráneos', 'Skull crushers']),
  -- Core
  (NULL, 'Plancha abdominal', 'Core', 'Peso corporal', ARRAY['Plancha', 'Plank']),
  (NULL, 'Crunch en polea', 'Core', 'Polea', ARRAY['Crunch abdominal en polea', 'Cable crunch']),
  (NULL, 'Elevación de piernas colgado', 'Core', 'Peso corporal', ARRAY['Elevaciones de piernas', 'Hanging leg raise'])
ON CONFLICT DO NOTHING;

-- ── 5. Columnas nullable catalog_exercise_id en routine_exercises y set_logs ─
ALTER TABLE public.routine_exercises
  ADD COLUMN IF NOT EXISTS catalog_exercise_id UUID NULL
  REFERENCES public.exercise_catalog(id) ON DELETE SET NULL;

ALTER TABLE public.set_logs
  ADD COLUMN IF NOT EXISTS catalog_exercise_id UUID NULL
  REFERENCES public.exercise_catalog(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_routine_exercises_catalog_id
  ON public.routine_exercises (catalog_exercise_id);

CREATE INDEX IF NOT EXISTS idx_set_logs_catalog_id
  ON public.set_logs (catalog_exercise_id);

-- ── 6. Backfill determinista sin perder ni alterar exercise_name ─────────────
-- 6a. Vincular routine_exercises contra catálogo global (nombre normalizado o alias)
UPDATE public.routine_exercises re
SET catalog_exercise_id = ec.id
FROM public.exercise_catalog ec
WHERE re.catalog_exercise_id IS NULL
  AND ec.coach_id IS NULL
  AND (
    ec.normalized_name = public.normalize_exercise_name(re.exercise_name)
    OR EXISTS (
      SELECT 1
      FROM unnest(ec.aliases) AS a
      WHERE public.normalize_exercise_name(a) = public.normalize_exercise_name(re.exercise_name)
    )
  );

-- 6b. Crear entradas privadas por coach para nombres de routine_exercises que no estaban en el catálogo global
INSERT INTO public.exercise_catalog (coach_id, name)
SELECT DISTINCT ON (r.coach_id, public.normalize_exercise_name(re.exercise_name))
  r.coach_id,
  trim(regexp_replace(re.exercise_name, '\s+', ' ', 'g')) AS clean_name
FROM public.routine_exercises re
JOIN public.routine_days rd ON rd.id = re.day_id
JOIN public.routines r ON r.id = rd.routine_id
WHERE re.catalog_exercise_id IS NULL
  AND length(public.normalize_exercise_name(re.exercise_name)) > 0
ORDER BY r.coach_id, public.normalize_exercise_name(re.exercise_name), re.id
ON CONFLICT DO NOTHING;

-- 6c. Vincular los routine_exercises restantes con el catálogo del propio coach
UPDATE public.routine_exercises re
SET catalog_exercise_id = ec.id
FROM public.routine_days rd
JOIN public.routines r ON r.id = rd.routine_id
JOIN public.exercise_catalog ec
  ON ec.coach_id = r.coach_id
WHERE re.day_id = rd.id
  AND re.catalog_exercise_id IS NULL
  AND ec.normalized_name = public.normalize_exercise_name(re.exercise_name);

-- 6d. Backfill de set_logs: primero heredar desde routine_exercises si exercise_id apunta a uno ya vinculado
UPDATE public.set_logs sl
SET catalog_exercise_id = re.catalog_exercise_id
FROM public.routine_exercises re
WHERE sl.catalog_exercise_id IS NULL
  AND sl.exercise_id = re.id
  AND re.catalog_exercise_id IS NOT NULL;

-- 6e. Backfill de set_logs restantes contra catálogo global (nombre normalizado o alias)
UPDATE public.set_logs sl
SET catalog_exercise_id = ec.id
FROM public.exercise_catalog ec
WHERE sl.catalog_exercise_id IS NULL
  AND ec.coach_id IS NULL
  AND (
    ec.normalized_name = public.normalize_exercise_name(sl.exercise_name)
    OR EXISTS (
      SELECT 1
      FROM unnest(ec.aliases) AS a
      WHERE public.normalize_exercise_name(a) = public.normalize_exercise_name(sl.exercise_name)
    )
  );

-- 6f. Backfill de set_logs restantes contra catálogo privado del coach del atleta
UPDATE public.set_logs sl
SET catalog_exercise_id = ec.id
FROM public.workout_logs wl
JOIN public.profiles p ON p.id = wl.client_id
JOIN public.exercise_catalog ec ON ec.coach_id = p.coach_id
WHERE sl.workout_log_id = wl.id
  AND sl.catalog_exercise_id IS NULL
  AND p.coach_id IS NOT NULL
  AND ec.normalized_name = public.normalize_exercise_name(sl.exercise_name);

-- 6g. Para cualquier nombre histórico huérfano en set_logs (de rutinas borradas antes), crear entrada en el catálogo del coach (o global si no tiene coach) y vincular
INSERT INTO public.exercise_catalog (coach_id, name)
SELECT DISTINCT ON (p.coach_id, public.normalize_exercise_name(sl.exercise_name))
  p.coach_id,
  trim(regexp_replace(sl.exercise_name, '\s+', ' ', 'g')) AS clean_name
FROM public.set_logs sl
JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
JOIN public.profiles p ON p.id = wl.client_id
WHERE sl.catalog_exercise_id IS NULL
  AND length(public.normalize_exercise_name(sl.exercise_name)) > 0
ORDER BY p.coach_id, public.normalize_exercise_name(sl.exercise_name), sl.id
ON CONFLICT DO NOTHING;

UPDATE public.set_logs sl
SET catalog_exercise_id = ec.id
FROM public.workout_logs wl
JOIN public.profiles p ON p.id = wl.client_id
JOIN public.exercise_catalog ec
  ON (ec.coach_id IS NOT DISTINCT FROM p.coach_id)
WHERE sl.workout_log_id = wl.id
  AND sl.catalog_exercise_id IS NULL
  AND ec.normalized_name = public.normalize_exercise_name(sl.exercise_name);

-- ── 7. Actualizar RPCs para agrupar por COALESCE(catalog_exercise_id::text, normalize_exercise_name(exercise_name)) ──

CREATE OR REPLACE FUNCTION public.get_weight_improved_kg(p_client_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_authorized BOOLEAN := false;
  v_total_improvement NUMERIC := 0.0;
  r_exercise RECORD;
  v_unique_dates DATE[];
  v_total_sessions INT;
  v_slice_size INT;
  v_early_dates DATE[];
  v_recent_dates DATE[];
  v_early_max NUMERIC;
  v_recent_max NUMERIC;
  v_diff NUMERIC;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  IF p_client_id IS NULL THEN
    RAISE EXCEPTION 'No autorizado para consultar el progreso de este atleta'
      USING ERRCODE = '42501';
  END IF;

  IF v_uid = p_client_id THEN
    v_is_authorized := true;
  ELSE
    SELECT EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = p_client_id
        AND p.coach_id = v_uid
    )
    INTO v_is_authorized;
  END IF;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'No autorizado para consultar el progreso de este atleta'
      USING ERRCODE = '42501';
  END IF;

  -- Agrupar por clave estable: catalog_exercise_id con fallback a nombre normalizado
  FOR r_exercise IN
    SELECT DISTINCT COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) AS ex_key
    FROM public.set_logs sl
    INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
    WHERE wl.client_id = p_client_id
      AND wl.completed = true
      AND sl.weight_kg IS NOT NULL
      AND length(COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name))) > 0
  LOOP
    SELECT array_agg(d.session_date ORDER BY d.session_date)
    INTO v_unique_dates
    FROM (
      SELECT DISTINCT wl.logged_date::date AS session_date
      FROM public.set_logs sl
      INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND sl.weight_kg IS NOT NULL
        AND COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) = r_exercise.ex_key
    ) d;

    v_total_sessions := array_length(v_unique_dates, 1);

    IF v_total_sessions >= 2 THEN
      v_slice_size := greatest(1, floor(v_total_sessions * 0.33)::int);

      v_early_dates := v_unique_dates[1 : v_slice_size];
      v_recent_dates := v_unique_dates[(v_total_sessions - v_slice_size + 1) : v_total_sessions];

      SELECT COALESCE(max(sl.weight_kg), 0)
      INTO v_early_max
      FROM public.set_logs sl
      INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) = r_exercise.ex_key
        AND wl.logged_date::date = ANY(v_early_dates);

      SELECT COALESCE(max(sl.weight_kg), 0)
      INTO v_recent_max
      FROM public.set_logs sl
      INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) = r_exercise.ex_key
        AND wl.logged_date::date = ANY(v_recent_dates);

      v_diff := v_recent_max - v_early_max;
      IF v_diff > 0 THEN
        v_total_improvement := v_total_improvement + v_diff;
      END IF;
    END IF;
  END LOOP;

  RETURN round(v_total_improvement, 1);
END;
$$;

REVOKE ALL ON FUNCTION public.get_weight_improved_kg(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_weight_improved_kg(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.award_workout_xp(p_workout_log_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid                 UUID := auth.uid();
  v_workout             RECORD;
  v_rank                RECORD;
  v_already_awarded     BOOLEAN := false;
  v_daily_awarded_count INTEGER := 0;
  v_valid_sets          INTEGER := 0;
  v_days_xp             INTEGER := 0;
  v_sets_xp             INTEGER := 0;
  v_raw_progress_xp     INTEGER := 0;
  v_progress_xp         INTEGER := 0;
  v_total_award         INTEGER := 0;
  v_inserted_id         UUID;
  v_new_total           INTEGER;
  v_new_level           INTEGER;
  r_ex                  RECORD;
  v_prev_max_weight     NUMERIC;
  v_delta_kg            NUMERIC;

  c_max_sessions_per_day    CONSTANT INTEGER := 2;
  c_max_sets_per_session    CONSTANT INTEGER := 40;
  c_max_weight_kg           CONSTANT NUMERIC := 500;
  c_max_reps                CONSTANT INTEGER := 200;
  c_max_delta_kg_per_ex     CONSTANT NUMERIC := 20;
  c_max_progress_xp_session CONSTANT INTEGER := 500;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  IF p_workout_log_id IS NULL THEN
    RAISE EXCEPTION 'workout_log_id requerido'
      USING ERRCODE = '22023';
  END IF;

  SELECT wl.id, wl.client_id, wl.logged_date::date AS logged_date, wl.created_at, wl.completed
  INTO v_workout
  FROM public.workout_logs wl
  WHERE wl.id = p_workout_log_id;

  IF NOT FOUND OR v_workout.client_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'No autorizado para reclamar XP de este entrenamiento'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  VALUES (v_uid, 0, 0, 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = v_uid
  FOR UPDATE;

  SELECT EXISTS (
    SELECT 1
    FROM public.workout_xp_awards a
    WHERE a.workout_log_id = p_workout_log_id
  ) INTO v_already_awarded;

  IF v_already_awarded THEN
    RETURN jsonb_build_object(
      'xpTotal',        COALESCE(v_rank.xp_total, 0),
      'rankLevel',      COALESCE(v_rank.rank_level, 0),
      'daysXp',         COALESCE(v_rank.days_xp, 0),
      'setsXp',         COALESCE(v_rank.sets_xp, 0),
      'progressXp',     COALESCE(v_rank.progress_xp, 0),
      'awardedXp',      0,
      'alreadyAwarded', true
    );
  END IF;

  IF NOT COALESCE(v_workout.completed, false) THEN
    RETURN jsonb_build_object(
      'xpTotal',        COALESCE(v_rank.xp_total, 0),
      'rankLevel',      COALESCE(v_rank.rank_level, 0),
      'daysXp',         COALESCE(v_rank.days_xp, 0),
      'setsXp',         COALESCE(v_rank.sets_xp, 0),
      'progressXp',     COALESCE(v_rank.progress_xp, 0),
      'awardedXp',      0,
      'alreadyAwarded', false
    );
  END IF;

  SELECT COUNT(*)
  INTO v_daily_awarded_count
  FROM public.workout_xp_awards a
  WHERE a.client_id = v_uid
    AND a.logged_date = v_workout.logged_date
    AND a.total_xp > 0;

  IF v_daily_awarded_count < c_max_sessions_per_day THEN
    SELECT COUNT(*)
    INTO v_valid_sets
    FROM public.set_logs sl
    WHERE sl.workout_log_id = p_workout_log_id
      AND sl.reps_done BETWEEN 1 AND c_max_reps
      AND COALESCE(sl.weight_kg, 0) BETWEEN 0 AND c_max_weight_kg;

    IF v_valid_sets > 0 THEN
      v_days_xp := 10;
      v_sets_xp := LEAST(v_valid_sets, c_max_sets_per_session);

      FOR r_ex IN
        SELECT
          COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) AS ex_key,
          MAX(sl.weight_kg) AS cur_max_weight
        FROM public.set_logs sl
        WHERE sl.workout_log_id = p_workout_log_id
          AND length(COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name))) > 0
          AND sl.reps_done BETWEEN 1 AND c_max_reps
          AND sl.weight_kg > 0
          AND sl.weight_kg <= c_max_weight_kg
        GROUP BY COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name))
      LOOP
        SELECT prev.max_weight
        INTO v_prev_max_weight
        FROM (
          SELECT
            wl_prev.logged_date,
            wl_prev.created_at,
            MAX(sl_prev.weight_kg) AS max_weight
          FROM public.set_logs sl_prev
          JOIN public.workout_logs wl_prev ON wl_prev.id = sl_prev.workout_log_id
          WHERE wl_prev.client_id = v_uid
            AND wl_prev.id <> p_workout_log_id
            AND wl_prev.completed = true
            AND (
              wl_prev.logged_date::date < v_workout.logged_date
              OR (
                wl_prev.logged_date::date = v_workout.logged_date
                AND wl_prev.created_at < v_workout.created_at
              )
            )
            AND COALESCE(sl_prev.catalog_exercise_id::text, public.normalize_exercise_name(sl_prev.exercise_name)) = r_ex.ex_key
            AND sl_prev.reps_done BETWEEN 1 AND c_max_reps
            AND sl_prev.weight_kg > 0
            AND sl_prev.weight_kg <= c_max_weight_kg
          GROUP BY wl_prev.id, wl_prev.logged_date, wl_prev.created_at
          ORDER BY wl_prev.logged_date DESC, wl_prev.created_at DESC
          LIMIT 1
        ) prev;

        IF v_prev_max_weight IS NOT NULL AND r_ex.cur_max_weight > v_prev_max_weight THEN
          v_delta_kg := LEAST(r_ex.cur_max_weight - v_prev_max_weight, c_max_delta_kg_per_ex);
          v_raw_progress_xp := v_raw_progress_xp + floor(v_delta_kg * 50)::int;
        END IF;
      END LOOP;

      v_progress_xp := LEAST(GREATEST(v_raw_progress_xp, 0), c_max_progress_xp_session);
    END IF;
  END IF;

  v_total_award := v_days_xp + v_sets_xp + v_progress_xp;

  INSERT INTO public.workout_xp_awards (
    workout_log_id, client_id, logged_date, days_xp, sets_xp, progress_xp, total_xp
  )
  VALUES (
    p_workout_log_id, v_uid, v_workout.logged_date, v_days_xp, v_sets_xp, v_progress_xp, v_total_award
  )
  ON CONFLICT (workout_log_id) DO NOTHING
  RETURNING workout_log_id INTO v_inserted_id;

  IF v_inserted_id IS NULL THEN
    RETURN jsonb_build_object(
      'xpTotal',        COALESCE(v_rank.xp_total, 0),
      'rankLevel',      COALESCE(v_rank.rank_level, 0),
      'daysXp',         COALESCE(v_rank.days_xp, 0),
      'setsXp',         COALESCE(v_rank.sets_xp, 0),
      'progressXp',     COALESCE(v_rank.progress_xp, 0),
      'awardedXp',      0,
      'alreadyAwarded', true
    );
  END IF;

  v_new_total := COALESCE(v_rank.xp_total, 0) + v_total_award;
  v_new_level := CASE
    WHEN v_new_total >= 30000 THEN 5
    WHEN v_new_total >= 12000 THEN 4
    WHEN v_new_total >= 5000  THEN 3
    WHEN v_new_total >= 2000  THEN 2
    WHEN v_new_total >= 500   THEN 1
    ELSE 0
  END;

  UPDATE public.athlete_ranks
     SET xp_total    = v_new_total,
         rank_level  = v_new_level,
         days_xp     = COALESCE(days_xp, 0) + v_days_xp,
         sets_xp     = COALESCE(sets_xp, 0) + v_sets_xp,
         progress_xp = COALESCE(progress_xp, 0) + v_progress_xp,
         updated_at  = now()
   WHERE client_id = v_uid
  RETURNING * INTO v_rank;

  RETURN jsonb_build_object(
    'xpTotal',        v_rank.xp_total,
    'rankLevel',      v_rank.rank_level,
    'daysXp',         v_rank.days_xp,
    'setsXp',         v_rank.sets_xp,
    'progressXp',     v_rank.progress_xp,
    'awardedXp',      v_total_award,
    'alreadyAwarded', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.award_workout_xp(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_workout_xp(UUID) TO authenticated;

