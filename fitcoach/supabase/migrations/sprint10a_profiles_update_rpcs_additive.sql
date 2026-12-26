-- supabase/migrations/sprint10a_profiles_update_rpcs_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PASO 3A (ADITIVO Y COMPATIBLE CON PWAs EN CACHÉ):
--   Crea los RPCs SECURITY DEFINER necesarios antes de revocar privilegios de
--   UPDATE sobre columnas sensibles de public.profiles (role, coach_id,
--   unlocked_frames, unlocked_banners, id, created_at).
--
-- Incluye:
--   1. public.validate_invite(p_code TEXT)
--   2. public.complete_coach_onboarding(p_full_name TEXT) — blindado contra
--      escalado de privilegios de clientes ya activos.
--   3. public.complete_client_onboarding(p_full_name TEXT, p_invite_code TEXT)
--      — consumo atómico de código de invitación + blindaje contra cambio de coach.
--   4. public.grant_client_frame(p_client_id UUID, p_frame_id TEXT)
--      — solo el coach asignado puede desbloquear un marco a su cliente.
--
-- Nota:
--   Este script NO revoca todavía privilegios de UPDATE en public.profiles.
--   Aplica primero este script + despliega el frontend de Paso 3A, y después
--   aplica sprint10b_profiles_column_privileges_restrictive.sql.
-- ─────────────────────────────────────────────────────────────────────────────

-- Asegurar columna used_at en invite_codes si aún no existía
ALTER TABLE public.invite_codes
  ADD COLUMN IF NOT EXISTS used_at TIMESTAMPTZ;

-- ── 1. Validar código de invitación sin exponer la tabla invite_codes ────────
CREATE OR REPLACE FUNCTION public.validate_invite(p_code TEXT)
RETURNS TABLE (
  coach_id UUID,
  coach_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT ic.coach_id, COALESCE(p.full_name, 'Tu Entrenador') AS coach_name
  FROM public.invite_codes ic
  JOIN public.profiles p ON p.id = ic.coach_id
  WHERE ic.code = upper(trim(p_code))
    AND ic.used_by IS NULL
    AND ic.expires_at > now()
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_invite(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_invite(TEXT) TO anon, authenticated;

-- ── 2. Onboarding de coach (bloquea escalado de clientes existentes) ─────────
CREATE OR REPLACE FUNCTION public.complete_coach_onboarding(p_full_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile RECORD;
  v_has_client_activity BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Nombre completo inválido'
      USING ERRCODE = '22023';
  END IF;

  SELECT id, role, coach_id, COALESCE(profile_completed, false) AS profile_completed
  INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil no encontrado'
      USING ERRCODE = '42501';
  END IF;

  -- Si ya es coach, permitir actualizar nombre en onboarding idempotente
  IF v_profile.role = 'coach' THEN
    UPDATE public.profiles
       SET full_name = trim(p_full_name),
           profile_completed = true
     WHERE id = v_uid;
    RETURN;
  END IF;

  -- Impedir que un cliente vinculado, con perfil completado o con historial escale a coach
  SELECT (
    EXISTS (SELECT 1 FROM public.assigned_routines ar WHERE ar.client_id = v_uid)
    OR EXISTS (SELECT 1 FROM public.workout_logs wl WHERE wl.client_id = v_uid)
  ) INTO v_has_client_activity;

  IF v_profile.coach_id IS NOT NULL
     OR v_profile.profile_completed = true
     OR v_has_client_activity THEN
    RAISE EXCEPTION 'No autorizado para cambiar a rol de entrenador'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
     SET full_name = trim(p_full_name),
         role = 'coach',
         profile_completed = true
   WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_coach_onboarding(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_coach_onboarding(TEXT) TO authenticated;

-- ── 3. Onboarding de cliente (atómico, un solo uso, no cambia coach existente)
CREATE OR REPLACE FUNCTION public.complete_client_onboarding(
  p_full_name TEXT,
  p_invite_code TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile RECORD;
  v_coach_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Nombre completo inválido'
      USING ERRCODE = '22023';
  END IF;

  IF p_invite_code IS NULL OR length(trim(p_invite_code)) = 0 THEN
    RAISE EXCEPTION 'Código de invitación requerido'
      USING ERRCODE = '22023';
  END IF;

  SELECT id, role, coach_id
  INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil no encontrado'
      USING ERRCODE = '42501';
  END IF;

  IF v_profile.role = 'coach' OR v_profile.coach_id IS NOT NULL THEN
    RAISE EXCEPTION 'La cuenta ya está vinculada o tiene otro rol'
      USING ERRCODE = '42501';
  END IF;

  -- Consumo atómico del código de invitación (previene race conditions)
  UPDATE public.invite_codes
     SET used_by = v_uid,
         used_at = now()
   WHERE code = upper(trim(p_invite_code))
     AND used_by IS NULL
     AND expires_at > now()
  RETURNING coach_id INTO v_coach_id;

  IF v_coach_id IS NULL THEN
    RAISE EXCEPTION 'Código de invitación inválido, expirado o ya utilizado'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.profiles
     SET full_name = trim(p_full_name),
         role = 'client',
         coach_id = v_coach_id
   WHERE id = v_uid;

  INSERT INTO public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  VALUES (v_uid, 0, 0, 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_client_onboarding(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_client_onboarding(TEXT, TEXT) TO authenticated;

-- ── 4. Premiar marco a un cliente (solo su coach asignado) ───────────────────
CREATE OR REPLACE FUNCTION public.grant_client_frame(
  p_client_id UUID,
  p_frame_id TEXT
)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean_frame TEXT := trim(COALESCE(p_frame_id, ''));
  v_is_coach BOOLEAN := false;
  v_updated TEXT[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  IF p_client_id IS NULL OR length(v_clean_frame) = 0 OR length(v_clean_frame) > 64 THEN
    RAISE EXCEPTION 'Parámetros de marco inválidos'
      USING ERRCODE = '22023';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = p_client_id
      AND p.coach_id = v_uid
  ) INTO v_is_coach;

  IF NOT v_is_coach THEN
    RAISE EXCEPTION 'Solo el entrenador asignado puede otorgar marcos a este atleta'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
     SET unlocked_frames = CASE
       WHEN v_clean_frame = ANY(COALESCE(unlocked_frames, '{}'::TEXT[]))
         THEN COALESCE(unlocked_frames, '{}'::TEXT[])
       ELSE array_append(COALESCE(unlocked_frames, '{}'::TEXT[]), v_clean_frame)
     END
   WHERE id = p_client_id
  RETURNING unlocked_frames INTO v_updated;

  RETURN COALESCE(v_updated, '{}'::TEXT[]);
END;
$$;

REVOKE ALL ON FUNCTION public.grant_client_frame(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_client_frame(UUID, TEXT) TO authenticated;

