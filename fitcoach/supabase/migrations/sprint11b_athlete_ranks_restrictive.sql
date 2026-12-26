-- supabase/migrations/sprint11b_athlete_ranks_restrictive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PASO 4B (RESTRICTIVO — APLICAR DESPUÉS DE PASO 4A Y DESPLIEGUE DEL FRONTEND):
--   Cierra completamente la escritura directa del cliente en public.athlete_ranks.
--   A partir de este momento, la XP y el rango solo pueden modificarse desde
--   el servidor mediante public.award_workout_xp(workout_log_id) y
--   public.get_or_create_athlete_rank().
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.athlete_ranks ENABLE ROW LEVEL SECURITY;

-- 1. Eliminar políticas permisivas de escritura directa del cliente
DROP POLICY IF EXISTS "own_rank" ON public.athlete_ranks;
DROP POLICY IF EXISTS "athlete_ranks: insert own" ON public.athlete_ranks;
DROP POLICY IF EXISTS "athlete_ranks: update own" ON public.athlete_ranks;

-- 2. Revocar permisos DML directos a anon y authenticated (solo SELECT a authenticated)
REVOKE ALL ON public.athlete_ranks FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.athlete_ranks FROM authenticated;
GRANT SELECT ON public.athlete_ranks TO authenticated;

-- 3. Mantener lectura segura: el atleta ve su rango; el coach solo ve sus clientes
DROP POLICY IF EXISTS "athlete_ranks: select own" ON public.athlete_ranks;
CREATE POLICY "athlete_ranks: select own"
  ON public.athlete_ranks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = client_id);

DROP POLICY IF EXISTS "coach_read_rank" ON public.athlete_ranks;
DROP POLICY IF EXISTS "athlete_ranks: coach select clients" ON public.athlete_ranks;
CREATE POLICY "athlete_ranks: coach select clients"
  ON public.athlete_ranks
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = public.athlete_ranks.client_id
        AND p.coach_id = auth.uid()
    )
  );

