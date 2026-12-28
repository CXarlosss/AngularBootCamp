-- supabase/migrations/sprint17b_cosmetics_equip_restrictive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 1B (RESTRICTIVO — APLICAR DESPUÉS DE DESPLEGAR EL FRONTEND DE FASE 3):
--   Cierra el UPDATE directo sobre columnas cosméticas de public.profiles para
--   que el equipamiento pase siempre por public.equip_cosmetics(...) con
--   validación de posesión en servidor.
--
-- Columnas PERMITIDAS para UPDATE directo del propio usuario:
--   - full_name, avatar_url, height_cm, birth_date, goal, level,
--     profile_completed, fcm_token
--
-- Columnas BLOQUEADAS para UPDATE directo (solo vía RPC SECURITY DEFINER):
--   - id, role, coach_id, created_at, unlocked_frames, unlocked_banners,
--     equipped_frame, banner_color, banner_pattern, equipped_color,
--     equipped_texture, equipped_banner, equipped_title,
--     migration_summary_seen_at
-- ─────────────────────────────────────────────────────────────────────────────

REVOKE UPDATE ON public.profiles FROM anon, authenticated;

GRANT UPDATE (
  full_name,
  avatar_url,
  height_cm,
  birth_date,
  goal,
  level,
  profile_completed,
  fcm_token
) ON public.profiles TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles: update own" ON public.profiles;

CREATE POLICY "profiles: update own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

