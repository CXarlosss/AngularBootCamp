-- supabase/migrations/sprint15a_coach_actionable_alerts_rpc.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 3 · ALERTAS ACCIONABLES PARA EL COACH (RPC EN SERVIDOR):
--
-- Crea public.get_coach_actionable_alerts() -> JSONB
--   - SECURITY DEFINER, SET search_path = public, EXECUTE solo para authenticated.
--   - Valida que auth.uid() sea un coach (role = 'coach') y consulta ÚNICAMENTE
--     los clientes con profiles.coach_id = auth.uid().
--   - Detecta 3 tipos de alertas accionables en una sola llamada:
--       1. inactivity: >= 5 días sin entrenar (high si >= 7 días, medium si 5-6).
--       2. plateau: 3 sesiones recientes sin mejorar ni peso máximo ni 1RM est.
--          (>1%) en el mismo ejercicio (agrupado por catalog_exercise_id con
--          fallback a normalize_exercise_name).
--       3. adherence_drop: caída >= 50% de sesiones en los últimos 7 días
--          frente a los 7 días previos (cuando la semana previa tuvo >= 2 sesiones).
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_coach_actionable_alerts()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid   UUID := auth.uid();
  v_role  TEXT;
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
      COALESCE(NULLIF(trim(p.full_name), ''), 'Atleta') AS client_name,
      p.created_at AS client_created_at
    FROM public.profiles p
    WHERE p.coach_id = v_uid
      AND p.role = 'client'
  ),
  -- 1. INACTIVIDAD: último entreno completado (o fecha de asignación si aún no entrenó)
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
  -- 2. ESTANCAMIENTO (PLATEAU): 3 sesiones recientes sin mejorar peso ni 1RM estimado (>1%)
  exercise_sessions AS (
    SELECT
      wl.client_id,
      mc.client_name,
      COALESCE(sl.catalog_exercise_id::text, public.normalize_exercise_name(sl.exercise_name)) AS ex_key,
      wl.id AS workout_log_id,
      wl.logged_date::date AS logged_date,
      wl.created_at,
      COALESCE(
        MAX(ec.name),
        MAX(sl.exercise_name)
      ) AS exercise_label,
      MAX(sl.weight_kg) AS max_weight,
      MAX(sl.weight_kg * (1.0 + sl.reps_done / 30.0)) AS best_est_1rm
    FROM public.set_logs sl
    JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
    JOIN my_clients mc ON mc.client_id = wl.client_id
    LEFT JOIN public.exercise_catalog ec ON ec.id = sl.catalog_exercise_id
    WHERE wl.completed = true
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
      -- Sin mejora en peso máximo ni en 1RM estimado (> 1%) durante las últimas 3 sesiones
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
  -- 3. CAÍDA DE ADHERENCIA SEMANAL: últimos 7 días vs 7 días previos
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

COMMENT ON FUNCTION public.get_coach_actionable_alerts() IS
  'Devuelve alertas accionables (inactividad, estancamiento por ejercicio del catálogo y caída de adherencia semanal) únicamente para los clientes del coach autenticado.';

