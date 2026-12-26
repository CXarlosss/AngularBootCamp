-- supabase/migrations/sprint10b_profiles_column_privileges_restrictive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PASO 3B (RESTRICTIVO — APLICAR DESPUÉS DE PASO 3A Y DESPLIEGUE DEL FRONTEND):
--   Cierra la escalada de privilegios por UPDATE de columnas sensibles en
--   public.profiles.
--
-- Columnas BLOQUEADAS para UPDATE directo desde el cliente:
--   - id, role, coach_id, created_at, unlocked_frames, unlocked_banners
--
-- Columnas PERMITIDAS para UPDATE del propio usuario (verificadas en tu
-- esquema real de Supabase):
--   - full_name, avatar_url, height_cm, birth_date, goal, level,
--     profile_completed, fcm_token, equipped_frame, banner_color, banner_pattern
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Revocar UPDATE completo sobre public.profiles a anon y authenticated
REVOKE UPDATE ON public.profiles FROM anon, authenticated;

-- 2. Conceder UPDATE únicamente sobre columnas de perfil/preferencias seguras
GRANT UPDATE (
  full_name,
  avatar_url,
  height_cm,
  birth_date,
  goal,
  level,
  profile_completed,
  fcm_token,
  equipped_frame,
  banner_color,
  banner_pattern
) ON public.profiles TO authenticated;

-- 3. Asegurar política RLS de UPDATE estricta (solo authenticated y con WITH CHECK)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles: update own" ON public.profiles;

CREATE POLICY "profiles: update own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

