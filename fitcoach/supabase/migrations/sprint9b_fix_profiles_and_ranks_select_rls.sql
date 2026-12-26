-- supabase/migrations/sprint9b_fix_profiles_and_ranks_select_rls.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PASO 1B (SEGURIDAD): CERRAR FUGAS DE LECTURA EN profiles Y athlete_ranks
--
-- Problemas actuales confirmados en Supabase:
--   1. public.profiles tiene "Public profiles are viewable by everyone"
--      (SELECT, roles={public}, qual=true) -> expone todos los perfiles
--      (incluyendo birth_date, height_cm, coach_id y fcm_token) incluso a anon.
--   2. public.profiles tiene "profiles_select" con (auth.jwt() ->> 'role') = 'coach'
--      y "Coaches can view their assigned clients" sobre {public} sin cubrir
--      el acceso del cliente al perfil de su coach.
--   3. public.athlete_ranks tiene "coach_read_rank" que solo comprueba
--      profiles.role = 'coach' -> cualquier coach puede leer el rango/XP
--      de atletas de otros coaches.
--
-- Cambio (100% compatible con clientes PWA nuevos y en caché):
--   - No modifica permisos de UPDATE ni rompe escritura de perfil/banner/XP.
--   - Introduce helper SECURITY DEFINER get_my_coach_id() para evitar
--     recursión infinita de RLS sobre profiles.
--   - Restringe SELECT en profiles a authenticated: propio perfil, clientes
--     asignados al coach y coach asignado al cliente. Revoca SELECT a anon.
--   - Restringe SELECT de coaches en athlete_ranks solo a sus propios clientes.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Helper sin recursión para obtener el coach_id del usuario actual ──────
CREATE OR REPLACE FUNCTION public.get_my_coach_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.coach_id
  FROM public.profiles p
  WHERE p.id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_coach_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_coach_id() TO authenticated;

-- ── 2. Endurecer SELECT en public.profiles ───────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE SELECT ON public.profiles FROM anon;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Coaches can view their assigned clients" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles: select own and related" ON public.profiles;
DROP POLICY IF EXISTS "profiles: select own and linked" ON public.profiles;

CREATE POLICY "profiles: select own and linked"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND (
      id = auth.uid()
      OR coach_id = auth.uid()
      OR id = public.get_my_coach_id()
    )
  );

-- ── 3. Endurecer SELECT de coaches en public.athlete_ranks ───────────────────
ALTER TABLE public.athlete_ranks ENABLE ROW LEVEL SECURITY;

REVOKE SELECT ON public.athlete_ranks FROM anon;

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

