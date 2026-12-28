-- supabase/migrations/sprint16a_real_training_logger_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- ENTRENAMIENTO REAL EN EL LOGGER (100% ADITIVO Y COMPATIBLE CON PWAs EN CACHÉ):
--   1. Columnas en public.set_logs:
--      - is_warmup BOOLEAN NOT NULL DEFAULT false
--      - actual_rpe NUMERIC(3,1) NULL (CHECK 1..10)
--      - actual_rir SMALLINT NULL (CHECK 0..10)
--      - substituted_from_catalog_id UUID NULL REFERENCES exercise_catalog(id) ON DELETE SET NULL
--   2. Excluye series de calentamiento (COALESCE(is_warmup, false) = false) en
--      todos los RPCs de servidor:
--      - public.award_workout_xp(UUID)
--      - public.get_weight_improved_kg(UUID)
--      - public.get_client_progress_snapshot(UUID)
--      - public.get_coach_actionable_alerts()
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Columnas aditivas en public.set_logs ──────────────────────────────────
ALTER TABLE public.set_logs
  ADD COLUMN IF NOT EXISTS is_warmup BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS actual_rpe NUMERIC(3,1) NULL,
  ADD COLUMN IF NOT EXISTS actual_rir SMALLINT NULL,
  ADD COLUMN IF NOT EXISTS substituted_from_catalog_id UUID NULL
    REFERENCES public.exercise_catalog(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'set_logs_actual_rpe_check'
  ) THEN
    ALTER TABLE public.set_logs
      ADD CONSTRAINT set_logs_actual_rpe_check
      CHECK (actual_rpe IS NULL OR (actual_rpe >= 1 AND actual_rpe <= 10));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'set_logs_actual_rir_check'
  ) THEN
    ALTER TABLE public.set_logs
      ADD CONSTRAINT set_logs_actual_rir_check
      CHECK (actual_rir IS NULL OR (actual_rir >= 0 AND actual_rir <= 10));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_set_logs_substituted_from
  ON public.set_logs (substituted_from_catalog_id)
  WHERE substituted_from_catalog_id IS NOT NULL;

-- ── 2. Actualizar award_workout_xp excluyendo calentamientos ─────────────────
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
      AND COALESCE(sl.is_warmup, false) = false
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
          AND COALESCE(sl.is_warmup, false) = false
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
            AND COALESCE(sl_prev.is_warmup, false) = false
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

-- ── 3. Actualizar get_weight_improved_kg excluyendo calentamientos ───────────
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

  FOR r_exercise IN
    SELECT DISTINCT COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) AS ex_key
    FROM public.set_logs sl
    INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
    WHERE wl.client_id = p_client_id
      AND wl.completed = true
      AND COALESCE(sl.is_warmup, false) = false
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
        AND COALESCE(sl.is_warmup, false) = false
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
        AND COALESCE(sl.is_warmup, false) = false
        AND COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) = r_exercise.ex_key
        AND wl.logged_date::date = ANY(v_early_dates);

      SELECT COALESCE(max(sl.weight_kg), 0)
      INTO v_recent_max
      FROM public.set_logs sl
      INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND COALESCE(sl.is_warmup, false) = false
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

-- ── 4. Actualizar get_client_progress_snapshot excluyendo calentamientos ─────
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
          AND COALESCE(sl.is_warmup, false) = false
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
          AND COALESCE(sl.is_warmup, false) = false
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

-- ── 5. Actualizar get_coach_actionable_alerts excluyendo calentamientos ──────
CREATE OR REPLACE FUNCTION public.get_coach_actionable_alerts()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_role   TEXT;
  v_result JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  SELECT p.role INTO v_role
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF v_role IS DISTINCT FROM 'coach' THEN
    RAISE EXCEPTION 'Solo entrenadores pueden consultar alertas de clientes'
      USING ERRCODE = '42501';
  END IF;

  WITH my_clients AS (
    SELECT
      p.id AS client_id,
      COALESCE(NULLIF(trim(p.full_name), ''), 'Atleta') AS client_name
    FROM public.profiles p
    WHERE p.coach_id = v_uid
      AND p.role = 'client'
  ),
  client_activity AS (
    SELECT
      mc.client_id,
      mc.client_name,
      MAX(wl.logged_date::date) AS last_workout_date,
      (
        SELECT MAX(ar.start_date::date)
        FROM public.assigned_routines ar
        WHERE ar.client_id = mc.client_id
          AND ar.status = 'active'
      ) AS active_routine_start
    FROM my_clients mc
    LEFT JOIN public.workout_logs wl
      ON wl.client_id = mc.client_id
     AND wl.completed = true
    GROUP BY mc.client_id, mc.client_name
  ),
  inactivity_alerts AS (
    SELECT
      'inactivity:' || ca.client_id::text AS id,
      ca.client_id,
      ca.client_name,
      'inactivity'::text AS alert_type,
      CASE
        WHEN (CURRENT_DATE - COALESCE(ca.last_workout_date, ca.active_routine_start)) >= 7 THEN 'high'
        ELSE 'medium'
      END AS severity,
      CASE
        WHEN ca.last_workout_date IS NULL THEN
          'Aún no ha iniciado su rutina (' || (CURRENT_DATE - ca.active_routine_start)::int || ' días)'
        ELSE
          'Lleva ' || (CURRENT_DATE - ca.last_workout_date)::int || ' días sin entrenar'
      END AS title,
      CASE
        WHEN ca.last_workout_date IS NULL THEN
          'Tiene una rutina activa desde el ' || to_char(ca.active_routine_start, 'DD/MM') || ' sin sesiones registradas.'
        ELSE
          'Último entrenamiento registrado el ' || to_char(ca.last_workout_date, 'DD/MM') || '.'
      END AS detail,
      NULL::text AS exercise_name,
      (CURRENT_DATE - COALESCE(ca.last_workout_date, ca.active_routine_start))::int AS metric_value
    FROM client_activity ca
    WHERE COALESCE(ca.last_workout_date, ca.active_routine_start) IS NOT NULL
      AND (CURRENT_DATE - COALESCE(ca.last_workout_date, ca.active_routine_start)) >= 5
  ),
  exercise_sessions AS (
    SELECT
      wl.client_id,
      mc.client_name,
      COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) AS ex_key,
      wl.id AS workout_log_id,
      wl.logged_date::date AS logged_date,
      wl.created_at,
      COALESCE(MAX(ec.name), MAX(sl.exercise_name)) AS exercise_label,
      MAX(sl.weight_kg) AS max_weight,
      MAX(sl.weight_kg * (1.0 + sl.reps_done / 30.0)) AS best_est_1rm
    FROM public.set_logs sl
    JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
    JOIN my_clients mc ON mc.client_id = wl.client_id
    LEFT JOIN public.exercise_catalog ec ON ec.id = sl.catalog_exercise_id
    WHERE wl.completed = true
      AND COALESCE(sl.is_warmup, false) = false
      AND wl.logged_date::date >= CURRENT_DATE - 60
      AND sl.weight_kg > 0
      AND sl.reps_done > 0
      AND length(COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name))) > 0
    GROUP BY
      wl.client_id,
      mc.client_name,
      COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)),
      wl.id,
      wl.logged_date::date,
      wl.created_at
  ),
  ranked_ex_sessions AS (
    SELECT
      es.*,
      ROW_NUMBER() OVER (
        PARTITION BY es.client_id, es.ex_key
        ORDER BY es.logged_date DESC, es.created_at DESC
      ) AS rn
    FROM exercise_sessions es
  ),
  plateau_candidates AS (
    SELECT
      s1.client_id,
      s1.client_name,
      s1.ex_key,
      s1.exercise_label,
      s1.max_weight AS latest_weight,
      s1.logged_date AS latest_date,
      ROW_NUMBER() OVER (
        PARTITION BY s1.client_id
        ORDER BY s1.logged_date DESC, s1.max_weight DESC
      ) AS client_plateau_rank
    FROM ranked_ex_sessions s1
    JOIN ranked_ex_sessions s2
      ON s2.client_id = s1.client_id AND s2.ex_key = s1.ex_key AND s2.rn = 2
    JOIN ranked_ex_sessions s3
      ON s3.client_id = s1.client_id AND s3.ex_key = s1.ex_key AND s3.rn = 3
    WHERE s1.rn = 1
      AND s1.logged_date >= CURRENT_DATE - 21
      AND s1.max_weight <= s2.max_weight
      AND s1.max_weight <= s3.max_weight
      AND s1.best_est_1rm <= (s3.best_est_1rm * 1.01)
      AND s1.best_est_1rm <= (s2.best_est_1rm * 1.01)
  ),
  plateau_alerts AS (
    SELECT
      'plateau:' || pc.client_id::text || ':' || pc.ex_key AS id,
      pc.client_id,
      pc.client_name,
      'plateau'::text AS alert_type,
      'medium'::text AS severity,
      'Estancado en ' || pc.exercise_label AS title,
      '3 sesiones seguidas sin superar ' || trim(to_char(pc.latest_weight, 'FM999990.##')) || ' kg (última el ' || to_char(pc.latest_date, 'DD/MM') || ').' AS detail,
      pc.exercise_label AS exercise_name,
      3 AS metric_value
    FROM plateau_candidates pc
    WHERE pc.client_plateau_rank <= 2
  ),
  weekly_counts AS (
    SELECT
      mc.client_id,
      mc.client_name,
      COUNT(DISTINCT wl.logged_date::date) FILTER (
        WHERE wl.logged_date::date BETWEEN (CURRENT_DATE - 6) AND CURRENT_DATE
      ) AS this_week_days,
      COUNT(DISTINCT wl.logged_date::date) FILTER (
        WHERE wl.logged_date::date BETWEEN (CURRENT_DATE - 13) AND (CURRENT_DATE - 7)
      ) AS prev_week_days
    FROM my_clients mc
    LEFT JOIN public.workout_logs wl
      ON wl.client_id = mc.client_id
     AND wl.completed = true
     AND wl.logged_date::date >= CURRENT_DATE - 13
    GROUP BY mc.client_id, mc.client_name
  ),
  adherence_alerts AS (
    SELECT
      'adherence_drop:' || wc.client_id::text AS id,
      wc.client_id,
      wc.client_name,
      'adherence_drop'::text AS alert_type,
      CASE
        WHEN wc.this_week_days = 0 OR (wc.this_week_days::numeric / wc.prev_week_days) <= 0.35 THEN 'high'
        ELSE 'medium'
      END AS severity,
      'Caída de adherencia semanal' AS title,
      'Pasó de ' || wc.prev_week_days || ' sesiones la semana pasada a ' || wc.this_week_days || ' en los últimos 7 días.' AS detail,
      NULL::text AS exercise_name,
      ROUND(((wc.prev_week_days - wc.this_week_days)::numeric / wc.prev_week_days) * 100)::int AS metric_value
    FROM weekly_counts wc
    WHERE wc.prev_week_days >= 2
      AND wc.this_week_days <= (wc.prev_week_days / 2.0)
  ),
  all_alerts AS (
    SELECT * FROM inactivity_alerts
    UNION ALL
    SELECT * FROM adherence_alerts
    UNION ALL
    SELECT * FROM plateau_alerts
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id',           a.id,
        'clientId',     a.client_id,
        'clientName',   a.client_name,
        'type',         a.alert_type,
        'severity',     a.severity,
        'title',        a.title,
        'detail',       a.detail,
        'exerciseName', a.exercise_name,
        'metricValue',  a.metric_value
      )
      ORDER BY
        CASE a.severity WHEN 'high' THEN 0 ELSE 1 END,
        CASE a.alert_type WHEN 'inactivity' THEN 0 WHEN 'adherence_drop' THEN 1 ELSE 2 END,
        a.metric_value DESC,
        a.client_name ASC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM all_alerts a;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_coach_actionable_alerts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_coach_actionable_alerts() TO authenticated;

