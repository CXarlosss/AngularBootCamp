-- supabase/migrations/sprint11a_server_workout_xp_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PASO 4A (ADITIVO Y COMPATIBLE CON PWAs EN CACHÉ):
--   Mueve el cálculo de XP de entrenamientos al servidor con:
--   1. Tabla public.workout_xp_awards (PK workout_log_id) para idempotencia
--      matemática real (incluso ante reintentos no consecutivos o carreras).
--   2. RPC public.get_or_create_athlete_rank() para inicializar/leer rango.
--   3. RPC public.award_workout_xp(p_workout_log_id UUID) que calcula XP
--      exclusivamente desde workout_logs y set_logs reales del atleta en BD,
--      con límites anti-abuso razonables:
--        - Solo sesiones completadas del propio auth.uid() con >= 1 serie válida.
--        - Máximo 2 entrenos premiados por fecha (logged_date).
--        - Máximo 40 series puntuables por sesión (reps 1..200, peso 0..500 kg).
--        - Mejora de peso por ejercicio acotada a +20 kg y progress_xp total
--          acotado a 500 XP por sesión (máximo absoluto: 550 XP/sesión).
--
-- Nota:
--   Este script NO elimina todavía la política "own_rank" de athlete_ranks para
--   no romper PWAs viejas en caché. Aplica 4A → despliega frontend → aplica 4B.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Tabla de registro idempotente de XP otorgada por entrenamiento ────────
CREATE TABLE IF NOT EXISTS public.workout_xp_awards (
  workout_log_id UUID PRIMARY KEY REFERENCES public.workout_logs(id) ON DELETE CASCADE,
  client_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  logged_date    DATE NOT NULL,
  days_xp        INTEGER NOT NULL DEFAULT 0,
  sets_xp        INTEGER NOT NULL DEFAULT 0,
  progress_xp    INTEGER NOT NULL DEFAULT 0,
  total_xp       INTEGER NOT NULL DEFAULT 0,
  awarded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_workout_xp_awards_client_date
  ON public.workout_xp_awards(client_id, logged_date);

ALTER TABLE public.workout_xp_awards ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.workout_xp_awards FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.workout_xp_awards FROM authenticated;
GRANT SELECT ON public.workout_xp_awards TO authenticated;

DROP POLICY IF EXISTS "workout_xp_awards: select own" ON public.workout_xp_awards;
CREATE POLICY "workout_xp_awards: select own"
  ON public.workout_xp_awards
  FOR SELECT
  TO authenticated
  USING (auth.uid() = client_id);

DROP POLICY IF EXISTS "workout_xp_awards: coach select clients" ON public.workout_xp_awards;
CREATE POLICY "workout_xp_awards: coach select clients"
  ON public.workout_xp_awards
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = public.workout_xp_awards.client_id
        AND p.coach_id = auth.uid()
    )
  );

-- ── 2. RPC seguro para leer o inicializar el rango del atleta ────────────────
CREATE OR REPLACE FUNCTION public.get_or_create_athlete_rank()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rank RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  VALUES (v_uid, 0, 0, 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = v_uid;

  RETURN jsonb_build_object(
    'xpTotal',    COALESCE(v_rank.xp_total, 0),
    'rankLevel',  COALESCE(v_rank.rank_level, 0),
    'daysXp',     COALESCE(v_rank.days_xp, 0),
    'setsXp',     COALESCE(v_rank.sets_xp, 0),
    'progressXp', COALESCE(v_rank.progress_xp, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_or_create_athlete_rank() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_athlete_rank() TO authenticated;

-- ── 3. RPC autoritativo e idempotente para otorgar XP por entrenamiento ──────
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

  -- Límites anti-abuso por sesión
  c_max_sessions_per_day    CONSTANT INTEGER := 2;
  c_max_sets_per_session    CONSTANT INTEGER := 40;
  c_max_weight_kg           CONSTANT NUMERIC := 500;
  c_max_reps                CONSTANT INTEGER := 200;
  c_max_delta_kg_per_ex     CONSTANT NUMERIC := 20;
  c_max_progress_xp_session CONSTANT INTEGER := 500;
BEGIN
  -- 0. Autenticación y ownership del workout_log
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

  -- Garantizar fila de rango existente y bloquearla para serializar actualizaciones del mismo atleta
  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  VALUES (v_uid, 0, 0, 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = v_uid
  FOR UPDATE;

  -- 1. Si ya se otorgó XP por este workout_log_id, salir de forma idempotente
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

  -- Si el entrenamiento no está marcado como completado, no otorgar XP aún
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

  -- 2. Comprobar tope diario de sesiones premiadas (máx. 2 por fecha)
  SELECT COUNT(*)
  INTO v_daily_awarded_count
  FROM public.workout_xp_awards a
  WHERE a.client_id = v_uid
    AND a.logged_date = v_workout.logged_date
    AND a.total_xp > 0;

  IF v_daily_awarded_count < c_max_sessions_per_day THEN
    -- 3. Contar series reales y válidas de este workout_log
    SELECT COUNT(*)
    INTO v_valid_sets
    FROM public.set_logs sl
    WHERE sl.workout_log_id = p_workout_log_id
      AND sl.reps_done BETWEEN 1 AND c_max_reps
      AND COALESCE(sl.weight_kg, 0) BETWEEN 0 AND c_max_weight_kg;

    IF v_valid_sets > 0 THEN
      v_days_xp := 10;
      v_sets_xp := LEAST(v_valid_sets, c_max_sets_per_session);

      -- 4. Calcular progress_xp por mejora real sobre la sesión previa más reciente de cada ejercicio
      FOR r_ex IN
        SELECT
          TRIM(LOWER(sl.exercise_name)) AS norm_name,
          MAX(sl.weight_kg) AS cur_max_weight
        FROM public.set_logs sl
        WHERE sl.workout_log_id = p_workout_log_id
          AND sl.exercise_name IS NOT NULL
          AND length(TRIM(sl.exercise_name)) > 0
          AND sl.reps_done BETWEEN 1 AND c_max_reps
          AND sl.weight_kg > 0
          AND sl.weight_kg <= c_max_weight_kg
        GROUP BY TRIM(LOWER(sl.exercise_name))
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
            AND TRIM(LOWER(sl_prev.exercise_name)) = r_ex.norm_name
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

  -- 5. Registrar premio de forma atómica (ON CONFLICT impide doble suma en carrera)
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

  -- 6. Actualizar athlete_ranks y recalcular rango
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

COMMENT ON FUNCTION public.award_workout_xp(UUID) IS
  'Calcula y otorga XP en servidor desde set_logs reales de un workout_log completado, idempotente por workout_log_id y con límites anti-abuso.';

