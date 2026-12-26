-- supabase/migrations/sprint9_fix_weight_improved_rpc_auth.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PASO 1 (SEGURIDAD): CERRAR FUGA DE DATOS EN public.get_weight_improved_kg
--
-- Problema:
--   La función original (sprint4_weight_improved_rpc.sql) es SECURITY DEFINER,
--   no fija search_path, mantiene EXECUTE para PUBLIC/anon por defecto y no
--   valida que auth.uid() sea el propio atleta ni su coach asignado.
--
-- Cambio (compatible con clientes PWA existentes):
--   1. Mantiene la firma exacta get_weight_improved_kg(p_client_id UUID) -> NUMERIC.
--   2. Fija search_path = public y cualifica todas las tablas con public.*.
--   3. Valida autenticación y autorización: solo el propio atleta o su coach
--      asignado (profiles.coach_id = auth.uid()) pueden invocarla.
--   4. Revoca EXECUTE de PUBLIC y anon; lo concede únicamente a authenticated.
-- ─────────────────────────────────────────────────────────────────────────────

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
  -- 0. Barrera de autenticación y autorización (fail-closed)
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

  -- 1. Iterar sobre cada ejercicio único que tenga sets registrados y completados para el cliente
  FOR r_exercise IN
    SELECT DISTINCT sl.exercise_name
    FROM public.set_logs sl
    INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
    WHERE wl.client_id = p_client_id
      AND wl.completed = true
      AND sl.weight_kg IS NOT NULL
  LOOP
    -- 2. Obtener todas las fechas de sesión únicas para este ejercicio ordenadas cronológicamente
    SELECT array_agg(d.session_date ORDER BY d.session_date)
    INTO v_unique_dates
    FROM (
      SELECT DISTINCT wl.logged_date::date AS session_date
      FROM public.set_logs sl
      INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND sl.weight_kg IS NOT NULL
        AND sl.exercise_name = r_exercise.exercise_name
    ) d;

    v_total_sessions := array_length(v_unique_dates, 1);

    -- 3. Si el atleta tiene al menos 2 sesiones de este ejercicio, comparamos el primer vs último tercio (33%)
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
        AND sl.exercise_name = r_exercise.exercise_name
        AND wl.logged_date::date = ANY(v_early_dates);

      SELECT COALESCE(max(sl.weight_kg), 0)
      INTO v_recent_max
      FROM public.set_logs sl
      INNER JOIN public.workout_logs wl ON wl.id = sl.workout_log_id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND sl.exercise_name = r_exercise.exercise_name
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

COMMENT ON FUNCTION public.get_weight_improved_kg(UUID) IS
  'Calcula la fuerza mejorada del atleta (KPI Kg Mejorados) mediante terciles (primer 33% vs último 33%). Protegida: solo accesible por el propio atleta o su coach asignado.';

