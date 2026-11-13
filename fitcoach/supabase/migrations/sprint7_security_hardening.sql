-- supabase/migrations/sprint7_security_hardening.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 1: HARDENING DE SEGURIDAD Y RLS
-- 1. Restricción de columnas editables en profiles (evita escalado de privilegios)
-- 2. Funciones SECURITY DEFINER para onboarding de coaches y clientes
-- 3. Validación de códigos de invitación sin exponer la tabla completa
-- 4. Protección estricta de athlete_ranks (XP e incrementos calculados en servidor)
-- 5. Restricción de inserción en notifications (solo coaches hacia sus clientes)
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. PROFILES ─────────────────────────────────────────────────────────────────
-- Revocar update completo para usuarios autenticados
revoke update on public.profiles from authenticated;

-- Permitir únicamente la edición de columnas seguras (perfil personal)
grant update (full_name, avatar_url) on public.profiles to authenticated;

-- Asegurar que la política para actualizar el propio perfil exista
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- 2. INVITE CODES ─────────────────────────────────────────────────────────────
-- Eliminar la política que permitía select(true) a cualquiera
drop policy if exists "invite_codes: anyone can read to validate" on public.invite_codes;

-- Función segura para validar un código de invitación sin enumerar la tabla
create or replace function public.validate_invite(p_code text)
returns table (
  coach_id uuid,
  coach_name text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select ic.coach_id, coalesce(p.full_name, 'Tu Entrenador') as coach_name
  from public.invite_codes ic
  join public.profiles p on p.id = ic.coach_id
  where ic.code = upper(trim(p_code))
    and ic.expires_at > now()
  limit 1;
end;
$$;

grant execute on function public.validate_invite(text) to authenticated, anon;

-- 3. ONBOARDING TRANSACCIONAL SEGURO ──────────────────────────────────────────

-- Onboarding de entrenador (asigna rol 'coach')
create or replace function public.complete_coach_onboarding(p_full_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  update public.profiles
  set full_name = trim(p_full_name),
      role = 'coach'
  where id = v_uid;
end;
$$;

grant execute on function public.complete_coach_onboarding(text) to authenticated;

-- Onboarding de atleta/cliente (valida código, asigna rol 'client' y vincula al coach)
create or replace function public.complete_client_onboarding(
  p_full_name text,
  p_invite_code text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_coach_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select ic.coach_id into v_coach_id
  from public.invite_codes ic
  where ic.code = upper(trim(p_invite_code))
    and ic.expires_at > now()
  limit 1;

  if v_coach_id is null then
    raise exception 'Código de invitación inválido o expirado';
  end if;

  update public.profiles
  set full_name = trim(p_full_name),
      role = 'client',
      coach_id = v_coach_id
  where id = v_uid;

  -- Inicializar registro de rango para el nuevo atleta
  insert into public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  values (v_uid, 0, 0, 0, 0, 0, now())
  on conflict (client_id) do nothing;
end;
$$;

grant execute on function public.complete_client_onboarding(text, text) to authenticated;

-- 4. ATHLETE_RANKS & GAMIFICACIÓN ─────────────────────────────────────────────
-- Eliminar políticas que permitían inserción y actualización directa desde el cliente
drop policy if exists "athlete_ranks: insert own" on public.athlete_ranks;
drop policy if exists "athlete_ranks: update own" on public.athlete_ranks;

-- Asegurar que los atletas puedan consultar su propio rango
drop policy if exists "athlete_ranks: select own" on public.athlete_ranks;
create policy "athlete_ranks: select own"
  on public.athlete_ranks for select
  to authenticated
  using (auth.uid() = client_id);

-- Obtener o inicializar de forma segura el rango del atleta actual
create or replace function public.get_or_create_athlete_rank()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rank record;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  insert into public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  values (v_uid, 0, 0, 0, 0, 0, now())
  on conflict (client_id) do nothing;

  select * into v_rank from public.athlete_ranks where client_id = v_uid;

  return jsonb_build_object(
    'xpTotal', v_rank.xp_total,
    'rankLevel', v_rank.rank_level,
    'daysXp', v_rank.days_xp,
    'setsXp', v_rank.sets_xp,
    'progressXp', v_rank.progress_xp
  );
end;
$$;

grant execute on function public.get_or_create_athlete_rank() to authenticated;

-- Incrementar XP de forma autoritativa en el servidor
create or replace function public.increment_athlete_xp(
  p_days_xp integer default 0,
  p_sets_xp integer default 0,
  p_progress_xp integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cur record;
  v_total integer;
  v_new_level integer;
  v_days integer := greatest(0, coalesce(p_days_xp, 0));
  v_sets integer := greatest(0, coalesce(p_sets_xp, 0));
  v_prog integer := greatest(0, coalesce(p_progress_xp, 0));
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  insert into public.athlete_ranks (client_id, xp_total, rank_level, days_xp, sets_xp, progress_xp, updated_at)
  values (v_uid, 0, 0, 0, 0, 0, now())
  on conflict (client_id) do nothing;

  update public.athlete_ranks
  set days_xp = days_xp + v_days,
      sets_xp = sets_xp + v_sets,
      progress_xp = progress_xp + v_prog,
      xp_total = xp_total + (v_days + v_sets + v_prog),
      updated_at = now()
  where client_id = v_uid
  returning * into v_cur;

  v_total := v_cur.xp_total;

  -- Rangos según especificación de FitCoach:
  -- Level 0: Recruta (< 500)
  -- Level 1: Legionario (500 - 1999)
  -- Level 2: Centurión (2000 - 4999)
  -- Level 3: Tribuno (5000 - 11999)
  -- Level 4: Semidiós (12000 - 29999)
  -- Level 5: Zeus (>= 30000)
  v_new_level := case
    when v_total >= 30000 then 5
    when v_total >= 12000 then 4
    when v_total >= 5000  then 3
    when v_total >= 2000  then 2
    when v_total >= 500   then 1
    else 0
  end;

  if v_cur.rank_level is distinct from v_new_level then
    update public.athlete_ranks
    set rank_level = v_new_level
    where client_id = v_uid;
    v_cur.rank_level := v_new_level;
  end if;

  return jsonb_build_object(
    'xpTotal', v_cur.xp_total,
    'rankLevel', v_cur.rank_level,
    'daysXp', v_cur.days_xp,
    'setsXp', v_cur.sets_xp,
    'progressXp', v_cur.progress_xp
  );
end;
$$;

grant execute on function public.increment_athlete_xp(integer, integer, integer) to authenticated;

-- 5. NOTIFICATIONS ────────────────────────────────────────────────────────────
-- Eliminar la política permisiva de inserción libre
drop policy if exists "Allow inserts by anyone (secured by app logic or service role)" on public.notifications;

-- Permitir únicamente a coaches insertar notificaciones para sus propios clientes
create policy "Coaches can insert notifications to their clients"
  on public.notifications for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles
      where id = notifications.user_id
        and coach_id = auth.uid()
    )
  );

