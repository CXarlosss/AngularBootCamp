-- supabase/migrations/sprint17a_progression_system_additive.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- FASE 1A (ADITIVO Y COMPATIBLE CON PWAs EN CACHÉ — SIN LIGAS NI RETOS TODAVÍA):
--   Implementa el núcleo de datos y servidor del nuevo sistema de progresión:
--   1. Catálogo autoritativo public.cosmetic_catalog (ID único, nombre único,
--      una única forma de obtención por cosmético).
--   2. Inventario idempotente public.user_cosmetic_unlocks (preserva sin pérdidas
--      todos los marcos/banners previos de profiles como 'legacy_import').
--   3. Función pura public.compute_rank_state(p_xp) con los 8 rangos nuevos
--      (Recluta → Leyenda) y divisiones IV–I en 4 tramos iguales (Leyenda sin
--      divisiones).
--   4. Función INTERNA public.sync_rank_unlocks (sin EXECUTE para PUBLIC, anon
--      ni authenticated) invocada solo desde RPCs SECURITY DEFINER.
--   5. Backfill aditivo sin pérdida de XP ni cosméticos existentes, marcando
--      los nuevos desbloqueos retroactivos como 'migration_backfill' para un
--      único modal resumen en el primer acceso.
--   6. RPCs autoritativos e idempotentes:
--        - public.get_or_create_athlete_rank()
--        - public.award_workout_xp(p_workout_log_id UUID) (conserva toda la
--          lógica anti-abuso y exclusión de is_warmup de sprint16a)
--        - public.get_progression_snapshot()
--        - public.equip_cosmetics(p_color, p_texture, p_frame, p_banner, p_title)
--        - public.mark_unlocks_seen(p_cosmetic_ids, p_mark_migration_summary)
--        - public.grant_client_frame(p_client_id, p_frame_id)
--
-- Nota:
--   NO aplicar directamente en producción sin revisión y pruebas en staging.
--   Este script NO revoca todavía privilegios de UPDATE de columnas cosméticas
--   en public.profiles para mantener compatibilidad con PWAs en caché.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Catálogo autoritativo de cosméticos ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.cosmetic_catalog (
  id                  TEXT PRIMARY KEY,
  slot                TEXT NOT NULL CHECK (slot IN ('color', 'texture', 'frame', 'banner', 'title')),
  name                TEXT NOT NULL,
  rarity              TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  source_type         TEXT NOT NULL CHECK (source_type IN ('rank', 'milestone', 'collection', 'season_league', 'coach')),
  collection_id       TEXT NULL CHECK (collection_id IS NULL OR collection_id IN ('militar', 'neon', 'fantasia')),
  required_rank_level SMALLINT NULL CHECK (required_rank_level IS NULL OR required_rank_level BETWEEN 0 AND 7),
  required_division   SMALLINT NULL CHECK (required_division IS NULL OR required_division BETWEEN 0 AND 3),
  required_xp         INTEGER NULL CHECK (required_xp IS NULL OR required_xp >= 0),
  milestone_metric    TEXT NULL CHECK (milestone_metric IS NULL OR milestone_metric IN ('days_xp', 'sets_xp', 'active_weeks')),
  milestone_threshold INTEGER NULL CHECK (milestone_threshold IS NULL OR milestone_threshold > 0),
  requirement_label   TEXT NOT NULL,
  sort_order          INTEGER NOT NULL DEFAULT 0,
  is_active           BOOLEAN NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Invariante: cada cosmético tiene exactamente UNA forma de obtenerse
  CONSTRAINT chk_cosmetic_single_source CHECK (
    (source_type = 'rank'
      AND required_rank_level IS NOT NULL
      AND required_xp IS NOT NULL
      AND milestone_metric IS NULL
      AND milestone_threshold IS NULL
      AND collection_id IS NULL)
    OR
    (source_type = 'milestone'
      AND milestone_metric IS NOT NULL
      AND milestone_threshold IS NOT NULL
      AND required_rank_level IS NULL
      AND required_division IS NULL
      AND required_xp IS NULL
      AND collection_id IS NULL)
    OR
    (source_type = 'collection'
      AND collection_id IS NOT NULL
      AND required_rank_level IS NULL
      AND required_division IS NULL
      AND required_xp IS NULL
      AND milestone_metric IS NULL
      AND milestone_threshold IS NULL)
    OR
    (source_type IN ('season_league', 'coach')
      AND collection_id IS NULL
      AND required_rank_level IS NULL
      AND required_division IS NULL
      AND required_xp IS NULL
      AND milestone_metric IS NULL
      AND milestone_threshold IS NULL)
  )
);

-- Invariante: nombre único sin distinguir mayúsculas/minúsculas
CREATE UNIQUE INDEX IF NOT EXISTS uq_cosmetic_catalog_name_lower
  ON public.cosmetic_catalog (lower(name));

ALTER TABLE public.cosmetic_catalog ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.cosmetic_catalog FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.cosmetic_catalog FROM authenticated;
GRANT SELECT ON public.cosmetic_catalog TO authenticated;

DROP POLICY IF EXISTS "cosmetic_catalog: select active" ON public.cosmetic_catalog;
CREATE POLICY "cosmetic_catalog: select active"
  ON public.cosmetic_catalog
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Poblar catálogo oficial de forma idempotente (42 ítems únicos)
INSERT INTO public.cosmetic_catalog (
  id, slot, name, rarity, source_type, collection_id,
  required_rank_level, required_division, required_xp,
  milestone_metric, milestone_threshold, requirement_label, sort_order
) VALUES
  -- ── RECLUTA (Nivel 0: 0..999 XP, paso 250) ────────────────────────────────
  ('color_gris_acero',          'color',   'Gris acero',        'common',    'rank', NULL, 0, 0,     0, NULL, NULL, 'Recluta IV (0 XP)',        10),
  ('texture_malla',             'texture', 'Malla',             'common',    'rank', NULL, 0, 1,   250, NULL, NULL, 'Recluta III (250 XP)',     11),
  ('frame_chapa',               'frame',   'Chapa',             'common',    'rank', NULL, 0, 2,   500, NULL, NULL, 'Recluta II (500 XP)',      12),
  ('banner_primer_paso',        'banner',  'Primer paso',       'common',    'rank', NULL, 0, 3,   750, NULL, NULL, 'Recluta I (750 XP)',       13),

  -- ── SOLDADO (Nivel 1: 1000..2999 XP, paso 500) ────────────────────────────
  ('color_verde_oliva',         'color',   'Verde oliva',       'common',    'rank', NULL, 1, 0,  1000, NULL, NULL, 'Soldado IV (1.000 XP)',    20),
  ('texture_camuflaje_tactico', 'texture', 'Camuflaje táctico', 'common',    'rank', NULL, 1, 1,  1500, NULL, NULL, 'Soldado III (1.500 XP)',   21),
  ('frame_placas',              'frame',   'Placas',            'common',    'rank', NULL, 1, 2,  2000, NULL, NULL, 'Soldado II (2.000 XP)',    22),
  ('banner_trinchera',          'banner',  'Trinchera',         'common',    'rank', NULL, 1, 3,  2500, NULL, NULL, 'Soldado I (2.500 XP)',     23),

  -- ── CABO (Nivel 2: 3000..5999 XP, paso 750) ───────────────────────────────
  ('color_cromo',               'color',   'Cromo',             'rare',      'rank', NULL, 2, 0,  3000, NULL, NULL, 'Cabo IV (3.000 XP)',       30),
  ('texture_metal_cepillado',   'texture', 'Metal cepillado',   'rare',      'rank', NULL, 2, 1,  3750, NULL, NULL, 'Cabo III (3.750 XP)',      31),
  ('frame_remaches',            'frame',   'Remaches',          'rare',      'rank', NULL, 2, 2,  4500, NULL, NULL, 'Cabo II (4.500 XP)',       32),
  ('banner_blindado',           'banner',  'Blindado',          'rare',      'rank', NULL, 2, 3,  5250, NULL, NULL, 'Cabo I (5.250 XP)',        33),

  -- ── SARGENTO (Nivel 3: 6000..10999 XP, paso 1250) ─────────────────────────
  ('color_bronce',              'color',   'Bronce',            'rare',      'rank', NULL, 3, 0,  6000, NULL, NULL, 'Sargento IV (6.000 XP)',   40),
  ('texture_cuero',             'texture', 'Cuero',             'rare',      'rank', NULL, 3, 1,  7250, NULL, NULL, 'Sargento III (7.250 XP)',  41),
  ('frame_hachas',              'frame',   'Hachas',            'rare',      'rank', NULL, 3, 2,  8500, NULL, NULL, 'Sargento II (8.500 XP)',   42),
  ('banner_forja',              'banner',  'Forja',             'legendary', 'rank', NULL, 3, 3,  9750, NULL, NULL, 'Sargento I (9.750 XP)',    43),

  -- ── TENIENTE (Nivel 4: 11000..17999 XP, paso 1750) ────────────────────────
  ('color_plata_lunar',         'color',   'Plata lunar',       'epic',      'rank', NULL, 4, 0, 11000, NULL, NULL, 'Teniente IV (11.000 XP)',  50),
  ('texture_runas',             'texture', 'Runas',             'epic',      'rank', NULL, 4, 1, 12750, NULL, NULL, 'Teniente III (12.750 XP)', 51),
  ('frame_alas',                'frame',   'Alas',              'epic',      'rank', NULL, 4, 2, 14500, NULL, NULL, 'Teniente II (14.500 XP)',  52),
  ('banner_guardian',           'banner',  'Guardián',          'epic',      'rank', NULL, 4, 3, 16250, NULL, NULL, 'Teniente I (16.250 XP)',   53),

  -- ── CAPITÁN (Nivel 5: 18000..27999 XP, paso 2500) ─────────────────────────
  ('color_oro_real',            'color',   'Oro real',          'epic',      'rank', NULL, 5, 0, 18000, NULL, NULL, 'Capitán IV (18.000 XP)',   60),
  ('texture_filigrana',         'texture', 'Filigrana',         'epic',      'rank', NULL, 5, 1, 20500, NULL, NULL, 'Capitán III (20.500 XP)',  61),
  ('frame_corona',              'frame',   'Corona',            'epic',      'rank', NULL, 5, 2, 23000, NULL, NULL, 'Capitán II (23.000 XP)',   62),
  ('banner_dragon',             'banner',  'Dragón',            'epic',      'rank', NULL, 5, 3, 25500, NULL, NULL, 'Capitán I (25.500 XP)',    63),

  -- ── COMANDANTE (Nivel 6: 28000..44999 XP, paso 4250) ──────────────────────
  ('color_cian_electrico',      'color',   'Cian eléctrico',    'epic',      'rank', NULL, 6, 0, 28000, NULL, NULL, 'Comandante IV (28.000 XP)',  70),
  ('texture_circuitos',         'texture', 'Circuitos',         'epic',      'rank', NULL, 6, 1, 32250, NULL, NULL, 'Comandante III (32.250 XP)', 71),
  ('frame_halo_neon',           'frame',   'Halo neón',         'epic',      'rank', NULL, 6, 2, 36500, NULL, NULL, 'Comandante II (36.500 XP)',  72),
  ('banner_aurora',             'banner',  'Aurora',            'epic',      'rank', NULL, 6, 3, 40750, NULL, NULL, 'Comandante I (40.750 XP)',   73),

  -- ── LEYENDA (Nivel 7: 45000+ XP, sin divisiones) ──────────────────────────
  ('frame_holografico',         'frame',   'Marco holográfico', 'legendary', 'rank', NULL, 7, NULL, 45000, NULL, NULL, 'Leyenda (45.000 XP)', 80),
  ('title_leyenda',             'title',   'Leyenda',           'legendary', 'rank', NULL, 7, NULL, 45000, NULL, NULL, 'Leyenda (45.000 XP)', 81),

  -- ── BANNERS DE HITOS DE ENTRENAMIENTO (servidor, independientes de ligas) ─
  ('banner_carbono',            'banner',  'Carbono',           'rare',      'milestone', NULL, NULL, NULL, NULL, 'days_xp',      150, '15 entrenamientos completados',                 100),
  ('banner_neon',               'banner',  'Neón',              'epic',      'milestone', NULL, NULL, NULL, NULL, 'sets_xp',      500, '500 series válidas registradas',                101),
  ('banner_holograma',          'banner',  'Holograma',         'legendary', 'milestone', NULL, NULL, NULL, NULL, 'active_weeks',  12, '12 semanas distintas entrenando (≥ 2 días/sem)', 102),

  -- ── COLECCIONES (catálogo preparado; desbloqueo por retos/ligas en Fase 5) ─
  ('banner_camuflaje',          'banner',  'Camuflaje',         'common',    'collection', 'militar',  NULL, NULL, NULL, NULL, NULL, 'Colección Militar · Reto semanal', 200),
  ('banner_blindaje',           'banner',  'Blindaje',          'rare',      'collection', 'militar',  NULL, NULL, NULL, NULL, NULL, 'Colección Militar · Reto semanal', 201),
  ('banner_alerta',             'banner',  'Alerta',            'rare',      'collection', 'militar',  NULL, NULL, NULL, NULL, NULL, 'Colección Militar · Liga de temporada', 202),

  ('banner_reticula_cian',      'banner',  'Retícula cian',     'rare',      'collection', 'neon',     NULL, NULL, NULL, NULL, NULL, 'Colección Neón · Reto semanal',    210),
  ('banner_ocaso',              'banner',  'Ocaso',             'epic',      'collection', 'neon',     NULL, NULL, NULL, NULL, NULL, 'Colección Neón · Reto semanal',    211),
  ('banner_pulso',              'banner',  'Pulso',             'epic',      'collection', 'neon',     NULL, NULL, NULL, NULL, NULL, 'Colección Neón · Liga de temporada', 212),

  ('banner_escamas_dragon',     'banner',  'Escamas de dragón', 'epic',      'collection', 'fantasia', NULL, NULL, NULL, NULL, NULL, 'Colección Fantasía · Reto semanal', 220),
  ('banner_arcano',             'banner',  'Arcano',            'epic',      'collection', 'fantasia', NULL, NULL, NULL, NULL, NULL, 'Colección Fantasía · Liga de temporada', 221),
  ('banner_fenix',              'banner',  'Fénix',             'legendary', 'collection', 'fantasia', NULL, NULL, NULL, NULL, NULL, 'Colección Fantasía · Liga de temporada', 222)
ON CONFLICT (id) DO UPDATE SET
  slot                = EXCLUDED.slot,
  name                = EXCLUDED.name,
  rarity              = EXCLUDED.rarity,
  source_type         = EXCLUDED.source_type,
  collection_id       = EXCLUDED.collection_id,
  required_rank_level = EXCLUDED.required_rank_level,
  required_division   = EXCLUDED.required_division,
  required_xp         = EXCLUDED.required_xp,
  milestone_metric    = EXCLUDED.milestone_metric,
  milestone_threshold = EXCLUDED.milestone_threshold,
  requirement_label   = EXCLUDED.requirement_label,
  sort_order          = EXCLUDED.sort_order,
  is_active           = true;

-- ── 2. Inventario idempotente de cosméticos desbloqueados por atleta ─────────
CREATE TABLE IF NOT EXISTS public.user_cosmetic_unlocks (
  client_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cosmetic_id   TEXT NOT NULL,
  slot          TEXT NOT NULL CHECK (slot IN ('color', 'texture', 'frame', 'banner', 'title', 'legacy_frame', 'legacy_banner')),
  unlock_source TEXT NOT NULL CHECK (unlock_source IN ('rank', 'milestone', 'collection', 'season_league', 'coach', 'legacy_import', 'migration_backfill')),
  source_ref    TEXT NULL,
  unlocked_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at       TIMESTAMPTZ NULL,

  PRIMARY KEY (client_id, cosmetic_id)
);

CREATE INDEX IF NOT EXISTS idx_user_cosmetic_unlocks_unseen
  ON public.user_cosmetic_unlocks (client_id)
  WHERE seen_at IS NULL;

ALTER TABLE public.user_cosmetic_unlocks ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_cosmetic_unlocks FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_cosmetic_unlocks FROM authenticated;
GRANT SELECT ON public.user_cosmetic_unlocks TO authenticated;

DROP POLICY IF EXISTS "user_cosmetic_unlocks: select own" ON public.user_cosmetic_unlocks;
CREATE POLICY "user_cosmetic_unlocks: select own"
  ON public.user_cosmetic_unlocks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = client_id);

DROP POLICY IF EXISTS "user_cosmetic_unlocks: coach select clients" ON public.user_cosmetic_unlocks;
CREATE POLICY "user_cosmetic_unlocks: coach select clients"
  ON public.user_cosmetic_unlocks
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = public.user_cosmetic_unlocks.client_id
        AND p.coach_id = auth.uid()
    )
  );

-- ── 3. Columnas aditivas en athlete_ranks y profiles ─────────────────────────
ALTER TABLE public.athlete_ranks
  ADD COLUMN IF NOT EXISTS rank_division   SMALLINT NULL,
  ADD COLUMN IF NOT EXISTS current_rank_id TEXT NOT NULL DEFAULT 'recluta';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS equipped_color            TEXT DEFAULT 'color_gris_acero',
  ADD COLUMN IF NOT EXISTS equipped_texture          TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS equipped_banner           TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS equipped_title            TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS migration_summary_seen_at TIMESTAMPTZ DEFAULT NULL;

-- ── 4. Función pura de cálculo de los 8 rangos y divisiones IV–I ─────────────
CREATE OR REPLACE FUNCTION public.compute_rank_state(p_xp INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_xp          INTEGER := GREATEST(COALESCE(p_xp, 0), 0);
  v_rank_level  SMALLINT;
  v_rank_id     TEXT;
  v_rank_name   TEXT;
  v_xp_base     INTEGER;
  v_xp_step     INTEGER;
  v_next_xp     INTEGER;
  v_has_divs    BOOLEAN := true;
  v_division    SMALLINT := NULL;
  v_div_label   TEXT := NULL;
  v_xp_in_div   INTEGER;
  v_pct         INTEGER;
  v_xp_to_next  INTEGER;
  v_div_labels  CONSTANT TEXT[] := ARRAY['IV', 'III', 'II', 'I'];
BEGIN
  IF v_xp >= 45000 THEN
    v_rank_level := 7;
    v_rank_id    := 'leyenda';
    v_rank_name  := 'Leyenda';
    v_xp_base    := 45000;
    v_xp_step    := 0;
    v_next_xp    := NULL;
    v_has_divs   := false;
  ELSIF v_xp >= 28000 THEN
    v_rank_level := 6;
    v_rank_id    := 'comandante';
    v_rank_name  := 'Comandante';
    v_xp_base    := 28000;
    v_xp_step    := 4250;
    v_next_xp    := 45000;
  ELSIF v_xp >= 18000 THEN
    v_rank_level := 5;
    v_rank_id    := 'capitan';
    v_rank_name  := 'Capitán';
    v_xp_base    := 18000;
    v_xp_step    := 2500;
    v_next_xp    := 28000;
  ELSIF v_xp >= 11000 THEN
    v_rank_level := 4;
    v_rank_id    := 'teniente';
    v_rank_name  := 'Teniente';
    v_xp_base    := 11000;
    v_xp_step    := 1750;
    v_next_xp    := 18000;
  ELSIF v_xp >= 6000 THEN
    v_rank_level := 3;
    v_rank_id    := 'sargento';
    v_rank_name  := 'Sargento';
    v_xp_base    := 6000;
    v_xp_step    := 1250;
    v_next_xp    := 11000;
  ELSIF v_xp >= 3000 THEN
    v_rank_level := 2;
    v_rank_id    := 'cabo';
    v_rank_name  := 'Cabo';
    v_xp_base    := 3000;
    v_xp_step    := 750;
    v_next_xp    := 6000;
  ELSIF v_xp >= 1000 THEN
    v_rank_level := 1;
    v_rank_id    := 'soldado';
    v_rank_name  := 'Soldado';
    v_xp_base    := 1000;
    v_xp_step    := 500;
    v_next_xp    := 3000;
  ELSE
    v_rank_level := 0;
    v_rank_id    := 'recluta';
    v_rank_name  := 'Recluta';
    v_xp_base    := 0;
    v_xp_step    := 250;
    v_next_xp    := 1000;
  END IF;

  IF NOT v_has_divs THEN
    v_division   := NULL;
    v_div_label  := NULL;
    v_pct        := 100;
    v_xp_to_next := 0;
  ELSE
    v_division   := LEAST(3, FLOOR((v_xp - v_xp_base)::numeric / v_xp_step)::smallint);
    v_div_label  := v_div_labels[v_division + 1];
    v_xp_in_div  := (v_xp - v_xp_base) - (v_division * v_xp_step);
    v_pct        := LEAST(100, GREATEST(0, ROUND((v_xp_in_div::numeric / v_xp_step) * 100)::int));
    v_xp_to_next := GREATEST(0, v_xp_step - v_xp_in_div);
  END IF;

  RETURN jsonb_build_object(
    'rankLevel',    v_rank_level,
    'rankId',       v_rank_id,
    'rankName',     v_rank_name,
    'division',     v_division,
    'divLabel',     v_div_label,
    'hasDivisions', v_has_divs,
    'xpBase',       v_xp_base,
    'xpStep',       v_xp_step,
    'nextRankXp',   v_next_xp,
    'pct',          v_pct,
    'xpToNext',     v_xp_to_next
  );
END;
$$;

REVOKE ALL ON FUNCTION public.compute_rank_state(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_rank_state(INTEGER) TO authenticated;

-- ── 5. Función INTERNA sync_rank_unlocks (SIN EXECUTE para roles cliente) ────
CREATE OR REPLACE FUNCTION public.sync_rank_unlocks(
  p_client_id    UUID,
  p_is_migration BOOLEAN DEFAULT false,
  p_mark_seen    BOOLEAN DEFAULT false
)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rank          RECORD;
  v_active_weeks  INTEGER := 0;
  v_new_ids       TEXT[] := '{}'::TEXT[];
  v_new_frames    TEXT[] := '{}'::TEXT[];
  v_new_banners   TEXT[] := '{}'::TEXT[];
  v_existing_f    TEXT[];
  v_existing_b    TEXT[];
  v_merged_f      TEXT[];
  v_merged_b      TEXT[];
BEGIN
  IF p_client_id IS NULL THEN
    RETURN '{}'::TEXT[];
  END IF;

  SELECT
    COALESCE(xp_total, 0)    AS xp_total,
    COALESCE(days_xp, 0)     AS days_xp,
    COALESCE(sets_xp, 0)     AS sets_xp,
    COALESCE(progress_xp, 0) AS progress_xp
  INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = p_client_id;

  IF NOT FOUND THEN
    RETURN '{}'::TEXT[];
  END IF;

  -- Constancia temporal real para Holograma (inmune a inflar pesos o spam en un solo día):
  -- semanas calendario distintas (<= hoy) con al menos 2 días distintos completados y >= 1 serie válida no warmup
  SELECT COUNT(*)::int
  INTO v_active_weeks
  FROM (
    SELECT date_trunc('week', d.logged_date::timestamp)::date AS week_start
    FROM (
      SELECT DISTINCT wl.logged_date::date AS logged_date
      FROM public.workout_logs wl
      JOIN public.set_logs sl ON sl.workout_log_id = wl.id
      WHERE wl.client_id = p_client_id
        AND wl.completed = true
        AND wl.logged_date::date <= CURRENT_DATE
        AND COALESCE(sl.is_warmup, false) = false
        AND sl.reps_done BETWEEN 1 AND 200
        AND COALESCE(sl.weight_kg, 0) BETWEEN 0 AND 500
    ) d
    GROUP BY date_trunc('week', d.logged_date::timestamp)::date
    HAVING COUNT(*) >= 2
  ) w;

  -- Insertar de forma idempotente todos los cosméticos de rango e hitos ganados
  WITH eligible AS (
    SELECT
      c.id,
      c.slot,
      CASE
        WHEN p_is_migration THEN 'migration_backfill'
        ELSE c.source_type
      END AS unlock_source,
      CASE
        WHEN p_mark_seen OR c.id = 'color_gris_acero' THEN now()
        ELSE NULL
      END AS seen_at
    FROM public.cosmetic_catalog c
    WHERE c.is_active = true
      AND (
        (c.source_type = 'rank' AND c.required_xp <= v_rank.xp_total)
        OR (
          c.source_type = 'milestone'
          AND (
            (c.milestone_metric = 'days_xp'       AND v_rank.days_xp >= c.milestone_threshold)
            OR (c.milestone_metric = 'sets_xp'    AND v_rank.sets_xp >= c.milestone_threshold)
            OR (c.milestone_metric = 'active_weeks' AND v_active_weeks >= c.milestone_threshold)
          )
        )
      )
  ),
  inserted AS (
    INSERT INTO public.user_cosmetic_unlocks (
      client_id, cosmetic_id, slot, unlock_source, source_ref, seen_at
    )
    SELECT
      p_client_id,
      e.id,
      e.slot,
      e.unlock_source,
      CASE WHEN p_is_migration THEN 'sprint17a_backfill' ELSE 'server_sync' END,
      e.seen_at
    FROM eligible e
    ON CONFLICT (client_id, cosmetic_id) DO NOTHING
    RETURNING cosmetic_id, slot
  )
  SELECT
    COALESCE(array_agg(i.cosmetic_id), '{}'::TEXT[]),
    COALESCE(array_agg(i.cosmetic_id) FILTER (WHERE i.slot = 'frame'), '{}'::TEXT[]),
    COALESCE(array_agg(i.cosmetic_id) FILTER (WHERE i.slot IN ('banner', 'color', 'texture')), '{}'::TEXT[])
  INTO v_new_ids, v_new_frames, v_new_banners
  FROM inserted i;

  -- Espejo append-only hacia profiles.unlocked_frames / unlocked_banners (jamás borra legado)
  IF array_length(v_new_frames, 1) IS NOT NULL OR array_length(v_new_banners, 1) IS NOT NULL THEN
    SELECT
      COALESCE(unlocked_frames, '{}'::TEXT[]),
      COALESCE(unlocked_banners, '{}'::TEXT[])
    INTO v_existing_f, v_existing_b
    FROM public.profiles
    WHERE id = p_client_id
    FOR UPDATE;

    IF FOUND THEN
      SELECT COALESCE(array_agg(DISTINCT x), '{}'::TEXT[])
        INTO v_merged_f
        FROM unnest(v_existing_f || v_new_frames) AS x
       WHERE x IS NOT NULL AND length(trim(x)) > 0;

      SELECT COALESCE(array_agg(DISTINCT x), '{}'::TEXT[])
        INTO v_merged_b
        FROM unnest(v_existing_b || v_new_banners) AS x
       WHERE x IS NOT NULL AND length(trim(x)) > 0;

      UPDATE public.profiles
         SET unlocked_frames  = v_merged_f,
             unlocked_banners = v_merged_b
       WHERE id = p_client_id;
    END IF;
  END IF;

  RETURN COALESCE(v_new_ids, '{}'::TEXT[]);
END;
$$;

-- CRÍTICO: función estrictamente interna (sin EXECUTE para PUBLIC, anon ni authenticated)
REVOKE ALL ON FUNCTION public.sync_rank_unlocks(UUID, BOOLEAN, BOOLEAN) FROM PUBLIC, anon, authenticated;

-- ── 6. Backfill sin pérdidas de cosméticos previos y rangos existentes ───────
DO $$
DECLARE
  r_prof RECORD;
  r_rank RECORD;
  v_state JSONB;
  v_item TEXT;
  v_new_backfill TEXT[];
BEGIN
  -- 6a. Preservar TODOS los marcos, banners, colores y texturas previos como legacy_import
  FOR r_prof IN
    SELECT
      id,
      equipped_frame,
      COALESCE(unlocked_frames, '{}'::TEXT[])  AS unlocked_frames,
      banner_color,
      banner_pattern,
      COALESCE(unlocked_banners, '{}'::TEXT[]) AS unlocked_banners
    FROM public.profiles
  LOOP
    -- Marcos previos + equipado actual
    FOR v_item IN
      SELECT DISTINCT trim(x)
      FROM unnest(
        r_prof.unlocked_frames
        || CASE
             WHEN r_prof.equipped_frame IS NOT NULL AND trim(r_prof.equipped_frame) NOT IN ('', 'none')
               THEN ARRAY[r_prof.equipped_frame]
             ELSE '{}'::TEXT[]
           END
      ) AS x
      WHERE x IS NOT NULL AND length(trim(x)) > 0
    LOOP
      INSERT INTO public.user_cosmetic_unlocks (
        client_id, cosmetic_id, slot, unlock_source, source_ref, seen_at
      )
      VALUES (
        r_prof.id, v_item, 'legacy_frame', 'legacy_import', 'sprint17a_legacy', now()
      )
      ON CONFLICT (client_id, cosmetic_id) DO NOTHING;
    END LOOP;

    -- Banners/colores/texturas previos + equipados actuales
    FOR v_item IN
      SELECT DISTINCT trim(x)
      FROM unnest(
        r_prof.unlocked_banners
        || CASE WHEN r_prof.banner_color   IS NOT NULL AND length(trim(r_prof.banner_color)) > 0   THEN ARRAY[r_prof.banner_color]   ELSE '{}'::TEXT[] END
        || CASE WHEN r_prof.banner_pattern IS NOT NULL AND length(trim(r_prof.banner_pattern)) > 0 THEN ARRAY[r_prof.banner_pattern] ELSE '{}'::TEXT[] END
      ) AS x
      WHERE x IS NOT NULL AND length(trim(x)) > 0
    LOOP
      INSERT INTO public.user_cosmetic_unlocks (
        client_id, cosmetic_id, slot, unlock_source, source_ref, seen_at
      )
      VALUES (
        r_prof.id, v_item, 'legacy_banner', 'legacy_import', 'sprint17a_legacy', now()
      )
      ON CONFLICT (client_id, cosmetic_id) DO NOTHING;
    END LOOP;
  END LOOP;

  -- 6b. Recalcular rango/división desde xp_total SIN tocar xp_total y conceder recompensas ganadas
  FOR r_rank IN
    SELECT client_id, COALESCE(xp_total, 0) AS xp_total
    FROM public.athlete_ranks
  LOOP
    v_state := public.compute_rank_state(r_rank.xp_total);

    UPDATE public.athlete_ranks
       SET rank_level      = (v_state->>'rankLevel')::int,
           rank_division   = CASE WHEN v_state->>'division' IS NULL THEN NULL ELSE (v_state->>'division')::smallint END,
           current_rank_id = v_state->>'rankId',
           updated_at      = now()
     WHERE client_id = r_rank.client_id;

    -- Conceder recompensas ganadas; si solo tiene el color base (0 XP), no mostrar modal resumen
    v_new_backfill := public.sync_rank_unlocks(
      r_rank.client_id,
      true,
      (r_rank.xp_total < 250)
    );

    IF r_rank.xp_total < 250 THEN
      UPDATE public.profiles
         SET migration_summary_seen_at = COALESCE(migration_summary_seen_at, now())
       WHERE id = r_rank.client_id;
    END IF;
  END LOOP;
END $$;

-- ── 7. Actualizar get_or_create_athlete_rank() ───────────────────────────────
CREATE OR REPLACE FUNCTION public.get_or_create_athlete_rank()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid   UUID := auth.uid();
  v_rank  RECORD;
  v_state JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.athlete_ranks (
    client_id, xp_total, rank_level, rank_division, current_rank_id,
    days_xp, sets_xp, progress_xp, updated_at
  )
  VALUES (v_uid, 0, 0, 0, 'recluta', 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = v_uid
  FOR UPDATE;

  v_state := public.compute_rank_state(COALESCE(v_rank.xp_total, 0));

  IF v_rank.rank_level IS DISTINCT FROM (v_state->>'rankLevel')::int
     OR v_rank.current_rank_id IS DISTINCT FROM (v_state->>'rankId')
     OR v_rank.rank_division IS DISTINCT FROM (CASE WHEN v_state->>'division' IS NULL THEN NULL ELSE (v_state->>'division')::smallint END)
  THEN
    UPDATE public.athlete_ranks
       SET rank_level      = (v_state->>'rankLevel')::int,
           rank_division   = CASE WHEN v_state->>'division' IS NULL THEN NULL ELSE (v_state->>'division')::smallint END,
           current_rank_id = v_state->>'rankId',
           updated_at      = now()
     WHERE client_id = v_uid
    RETURNING * INTO v_rank;
  END IF;

  PERFORM public.sync_rank_unlocks(v_uid, false, true);

  RETURN jsonb_build_object(
    'xpTotal',      COALESCE(v_rank.xp_total, 0),
    'rankLevel',    COALESCE(v_rank.rank_level, 0),
    'rankDivision', v_rank.rank_division,
    'rankId',       COALESCE(v_rank.current_rank_id, 'recluta'),
    'daysXp',       COALESCE(v_rank.days_xp, 0),
    'setsXp',       COALESCE(v_rank.sets_xp, 0),
    'progressXp',   COALESCE(v_rank.progress_xp, 0),
    'rankState',    v_state
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_or_create_athlete_rank() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_athlete_rank() TO authenticated;

-- ── 8. Actualizar award_workout_xp(p_workout_log_id UUID) ────────────────────
-- Mantiene intactas las garantías de sprint16a (exclusión is_warmup, topes
-- anti-abuso, idempotencia por workout_log_id) y añade el nuevo sistema de
-- 8 rangos + desbloqueo idempotente interno sin ligas ni retos (Fase 5).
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
  v_old_total           INTEGER;
  v_new_total           INTEGER;
  v_prev_state          JSONB;
  v_curr_state          JSONB;
  v_promoted            BOOLEAN := false;
  v_new_unlock_ids      TEXT[] := '{}'::TEXT[];
  v_new_unlocks_json    JSONB := '[]'::JSONB;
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

  INSERT INTO public.athlete_ranks (
    client_id, xp_total, rank_level, rank_division, current_rank_id,
    days_xp, sets_xp, progress_xp, updated_at
  )
  VALUES (v_uid, 0, 0, 0, 'recluta', 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = v_uid
  FOR UPDATE;

  v_old_total  := COALESCE(v_rank.xp_total, 0);
  v_prev_state := public.compute_rank_state(v_old_total);

  -- 1. Idempotencia estricta por workout_log_id
  SELECT EXISTS (
    SELECT 1
    FROM public.workout_xp_awards a
    WHERE a.workout_log_id = p_workout_log_id
  ) INTO v_already_awarded;

  IF v_already_awarded THEN
    RETURN jsonb_build_object(
      'xpTotal',        v_old_total,
      'rankLevel',      (v_prev_state->>'rankLevel')::int,
      'rankDivision',   CASE WHEN v_prev_state->>'division' IS NULL THEN NULL ELSE (v_prev_state->>'division')::int END,
      'rankId',         v_prev_state->>'rankId',
      'daysXp',         COALESCE(v_rank.days_xp, 0),
      'setsXp',         COALESCE(v_rank.sets_xp, 0),
      'progressXp',     COALESCE(v_rank.progress_xp, 0),
      'awardedXp',      0,
      'alreadyAwarded', true,
      'previousRank',   v_prev_state,
      'currentRank',    v_prev_state,
      'promoted',       false,
      'newUnlocks',     '[]'::JSONB
    );
  END IF;

  IF NOT COALESCE(v_workout.completed, false) THEN
    RETURN jsonb_build_object(
      'xpTotal',        v_old_total,
      'rankLevel',      (v_prev_state->>'rankLevel')::int,
      'rankDivision',   CASE WHEN v_prev_state->>'division' IS NULL THEN NULL ELSE (v_prev_state->>'division')::int END,
      'rankId',         v_prev_state->>'rankId',
      'daysXp',         COALESCE(v_rank.days_xp, 0),
      'setsXp',         COALESCE(v_rank.sets_xp, 0),
      'progressXp',     COALESCE(v_rank.progress_xp, 0),
      'awardedXp',      0,
      'alreadyAwarded', false,
      'previousRank',   v_prev_state,
      'currentRank',    v_prev_state,
      'promoted',       false,
      'newUnlocks',     '[]'::JSONB
    );
  END IF;

  -- 2. Tope diario de sesiones premiadas (máx. 2 por fecha)
  SELECT COUNT(*)
  INTO v_daily_awarded_count
  FROM public.workout_xp_awards a
  WHERE a.client_id = v_uid
    AND a.logged_date = v_workout.logged_date
    AND a.total_xp > 0;

  IF v_daily_awarded_count < c_max_sessions_per_day THEN
    -- 3. Contar series reales válidas (excluyendo calentamientos)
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

      -- 4. Progreso real sobre sesión previa más reciente por ejercicio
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

  -- 5. Registro atómico idempotente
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
      'xpTotal',        v_old_total,
      'rankLevel',      (v_prev_state->>'rankLevel')::int,
      'rankDivision',   CASE WHEN v_prev_state->>'division' IS NULL THEN NULL ELSE (v_prev_state->>'division')::int END,
      'rankId',         v_prev_state->>'rankId',
      'daysXp',         COALESCE(v_rank.days_xp, 0),
      'setsXp',         COALESCE(v_rank.sets_xp, 0),
      'progressXp',     COALESCE(v_rank.progress_xp, 0),
      'awardedXp',      0,
      'alreadyAwarded', true,
      'previousRank',   v_prev_state,
      'currentRank',    v_prev_state,
      'promoted',       false,
      'newUnlocks',     '[]'::JSONB
    );
  END IF;

  -- 6. Actualizar athlete_ranks con el nuevo sistema de 8 rangos y divisiones
  v_new_total  := v_old_total + v_total_award;
  v_curr_state := public.compute_rank_state(v_new_total);

  UPDATE public.athlete_ranks
     SET xp_total        = v_new_total,
         rank_level      = (v_curr_state->>'rankLevel')::int,
         rank_division   = CASE WHEN v_curr_state->>'division' IS NULL THEN NULL ELSE (v_curr_state->>'division')::smallint END,
         current_rank_id = v_curr_state->>'rankId',
         days_xp         = COALESCE(days_xp, 0) + v_days_xp,
         sets_xp         = COALESCE(sets_xp, 0) + v_sets_xp,
         progress_xp     = COALESCE(progress_xp, 0) + v_progress_xp,
         updated_at      = now()
   WHERE client_id = v_uid
  RETURNING * INTO v_rank;

  -- 7. Sincronizar desbloqueos en servidor de forma interna e idempotente
  v_new_unlock_ids := public.sync_rank_unlocks(v_uid, false, false);

  v_promoted := (
    (v_curr_state->>'rankLevel')::int > (v_prev_state->>'rankLevel')::int
    OR (
      (v_curr_state->>'rankLevel')::int = (v_prev_state->>'rankLevel')::int
      AND v_curr_state->>'division' IS NOT NULL
      AND v_prev_state->>'division' IS NOT NULL
      AND (v_curr_state->>'division')::int > (v_prev_state->>'division')::int
    )
  );

  IF array_length(v_new_unlock_ids, 1) IS NOT NULL THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id',               c.id,
          'slot',             c.slot,
          'name',             c.name,
          'rarity',           c.rarity,
          'sourceType',       c.source_type,
          'requirementLabel', c.requirement_label
        )
        ORDER BY c.sort_order
      ),
      '[]'::JSONB
    )
    INTO v_new_unlocks_json
    FROM public.cosmetic_catalog c
    WHERE c.id = ANY(v_new_unlock_ids);
  END IF;

  RETURN jsonb_build_object(
    'xpTotal',        v_rank.xp_total,
    'rankLevel',      v_rank.rank_level,
    'rankDivision',   v_rank.rank_division,
    'rankId',         v_rank.current_rank_id,
    'daysXp',         v_rank.days_xp,
    'setsXp',         v_rank.sets_xp,
    'progressXp',     v_rank.progress_xp,
    'awardedXp',      v_total_award,
    'alreadyAwarded', false,
    'previousRank',   v_prev_state,
    'currentRank',    v_curr_state,
    'promoted',       v_promoted,
    'newUnlocks',     v_new_unlocks_json
  );
END;
$$;

REVOKE ALL ON FUNCTION public.award_workout_xp(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_workout_xp(UUID) TO authenticated;

-- ── 9. Snapshot autoritativo de progresión y cosméticos (Fase 1) ─────────────
CREATE OR REPLACE FUNCTION public.get_progression_snapshot()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid           UUID := auth.uid();
  v_rank          RECORD;
  v_prof          RECORD;
  v_state         JSONB;
  v_unlocks       JSONB;
  v_unseen        JSONB;
  v_mig_unlocks   JSONB;
  v_mig_pending   BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.athlete_ranks (
    client_id, xp_total, rank_level, rank_division, current_rank_id,
    days_xp, sets_xp, progress_xp, updated_at
  )
  VALUES (v_uid, 0, 0, 0, 'recluta', 0, 0, 0, now())
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO v_rank
  FROM public.athlete_ranks
  WHERE client_id = v_uid
  FOR UPDATE;

  v_state := public.compute_rank_state(COALESCE(v_rank.xp_total, 0));

  IF v_rank.rank_level IS DISTINCT FROM (v_state->>'rankLevel')::int
     OR v_rank.current_rank_id IS DISTINCT FROM (v_state->>'rankId')
     OR v_rank.rank_division IS DISTINCT FROM (CASE WHEN v_state->>'division' IS NULL THEN NULL ELSE (v_state->>'division')::smallint END)
  THEN
    UPDATE public.athlete_ranks
       SET rank_level      = (v_state->>'rankLevel')::int,
           rank_division   = CASE WHEN v_state->>'division' IS NULL THEN NULL ELSE (v_state->>'division')::smallint END,
           current_rank_id = v_state->>'rankId',
           updated_at      = now()
     WHERE client_id = v_uid
    RETURNING * INTO v_rank;
  END IF;

  -- Auto-curación idempotente de desbloqueos internos
  PERFORM public.sync_rank_unlocks(v_uid, false, false);

  SELECT
    id, role,
    equipped_color, equipped_texture, equipped_frame, equipped_banner, equipped_title,
    banner_color, banner_pattern,
    migration_summary_seen_at
  INTO v_prof
  FROM public.profiles
  WHERE id = v_uid;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'cosmeticId',   u.cosmetic_id,
        'slot',         u.slot,
        'unlockSource', u.unlock_source,
        'unlockedAt',   u.unlocked_at,
        'seenAt',       u.seen_at
      )
      ORDER BY u.unlocked_at ASC, u.cosmetic_id ASC
    ),
    '[]'::JSONB
  )
  INTO v_unlocks
  FROM public.user_cosmetic_unlocks u
  WHERE u.client_id = v_uid;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id',               c.id,
        'slot',             c.slot,
        'name',             c.name,
        'rarity',           c.rarity,
        'sourceType',       c.source_type,
        'requirementLabel', c.requirement_label,
        'unlockSource',     u.unlock_source
      )
      ORDER BY c.sort_order ASC
    ),
    '[]'::JSONB
  )
  INTO v_unseen
  FROM public.user_cosmetic_unlocks u
  JOIN public.cosmetic_catalog c ON c.id = u.cosmetic_id
  WHERE u.client_id = v_uid
    AND u.seen_at IS NULL
    AND u.unlock_source <> 'migration_backfill';

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id',               c.id,
        'slot',             c.slot,
        'name',             c.name,
        'rarity',           c.rarity,
        'sourceType',       c.source_type,
        'requirementLabel', c.requirement_label
      )
      ORDER BY c.sort_order ASC
    ),
    '[]'::JSONB
  )
  INTO v_mig_unlocks
  FROM public.user_cosmetic_unlocks u
  JOIN public.cosmetic_catalog c ON c.id = u.cosmetic_id
  WHERE u.client_id = v_uid
    AND u.seen_at IS NULL
    AND u.unlock_source = 'migration_backfill';

  v_mig_pending := (v_prof.migration_summary_seen_at IS NULL AND jsonb_array_length(v_mig_unlocks) > 0);

  RETURN jsonb_build_object(
    'rank', jsonb_build_object(
      'xpTotal',      COALESCE(v_rank.xp_total, 0),
      'rankLevel',    COALESCE(v_rank.rank_level, 0),
      'rankDivision', v_rank.rank_division,
      'rankId',       COALESCE(v_rank.current_rank_id, 'recluta'),
      'daysXp',       COALESCE(v_rank.days_xp, 0),
      'setsXp',       COALESCE(v_rank.sets_xp, 0),
      'progressXp',   COALESCE(v_rank.progress_xp, 0)
    ),
    'rankState', v_state,
    'equipped', jsonb_build_object(
      'color',         COALESCE(v_prof.equipped_color, 'color_gris_acero'),
      'texture',       v_prof.equipped_texture,
      'frame',         COALESCE(v_prof.equipped_frame, 'none'),
      'banner',        v_prof.equipped_banner,
      'title',         v_prof.equipped_title,
      'legacyColor',   v_prof.banner_color,
      'legacyPattern', v_prof.banner_pattern
    ),
    'unlocks',                 v_unlocks,
    'unseenUnlocks',           v_unseen,
    'migrationSummaryPending', v_mig_pending,
    'migrationUnlocks',        v_mig_unlocks
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_progression_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_progression_snapshot() TO authenticated;

-- ── 10. Equipar cosméticos validando posesión en servidor ────────────────────
CREATE OR REPLACE FUNCTION public.equip_cosmetics(
  p_color   TEXT DEFAULT NULL,
  p_texture TEXT DEFAULT NULL,
  p_frame   TEXT DEFAULT NULL,
  p_banner  TEXT DEFAULT NULL,
  p_title   TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid      UUID := auth.uid();
  v_prof     RECORD;
  v_is_coach BOOLEAN := false;
  v_color    TEXT;
  v_texture  TEXT;
  v_frame    TEXT;
  v_banner   TEXT;
  v_title    TEXT;
  v_owns     BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  SELECT
    id, role,
    equipped_color, equipped_texture, equipped_frame, equipped_banner, equipped_title
  INTO v_prof
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil no encontrado'
      USING ERRCODE = '42501';
  END IF;

  v_is_coach := (v_prof.role = 'coach');

  -- Asegurar que los desbloqueos por rango del atleta estén al día antes de validar
  PERFORM public.sync_rank_unlocks(v_uid, false, false);

  -- Resolver valores (NULL = conservar actual; '' o 'none' = desequipar slots opcionales)
  v_color   := CASE WHEN p_color   IS NULL THEN COALESCE(v_prof.equipped_color, 'color_gris_acero') WHEN trim(p_color) IN ('', 'none')   THEN 'color_gris_acero' ELSE trim(p_color) END;
  v_texture := CASE WHEN p_texture IS NULL THEN v_prof.equipped_texture WHEN trim(p_texture) IN ('', 'none') THEN NULL ELSE trim(p_texture) END;
  v_frame   := CASE WHEN p_frame   IS NULL THEN COALESCE(v_prof.equipped_frame, 'none') WHEN trim(p_frame) IN ('', 'none') THEN 'none' ELSE trim(p_frame) END;
  v_banner  := CASE WHEN p_banner  IS NULL THEN v_prof.equipped_banner WHEN trim(p_banner) IN ('', 'none') THEN NULL ELSE trim(p_banner) END;
  v_title   := CASE WHEN p_title   IS NULL THEN v_prof.equipped_title  WHEN trim(p_title)  IN ('', 'none') THEN NULL ELSE trim(p_title) END;

  -- Validar posesión de cada slot modificado para clientes
  IF NOT v_is_coach THEN
    -- Color
    IF p_color IS NOT NULL AND v_color <> 'color_gris_acero' THEN
      SELECT EXISTS (
        SELECT 1 FROM public.user_cosmetic_unlocks u
        WHERE u.client_id = v_uid
          AND u.cosmetic_id = v_color
          AND u.slot IN ('color', 'legacy_banner')
      ) INTO v_owns;
      IF NOT v_owns THEN
        RAISE EXCEPTION 'Color no desbloqueado: %', v_color USING ERRCODE = '42501';
      END IF;
    END IF;

    -- Textura
    IF p_texture IS NOT NULL AND v_texture IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.user_cosmetic_unlocks u
        WHERE u.client_id = v_uid
          AND u.cosmetic_id = v_texture
          AND u.slot IN ('texture', 'legacy_banner')
      ) INTO v_owns;
      IF NOT v_owns THEN
        RAISE EXCEPTION 'Textura no desbloqueada: %', v_texture USING ERRCODE = '42501';
      END IF;
    END IF;

    -- Marco
    IF p_frame IS NOT NULL AND v_frame <> 'none' THEN
      SELECT EXISTS (
        SELECT 1 FROM public.user_cosmetic_unlocks u
        WHERE u.client_id = v_uid
          AND u.cosmetic_id = v_frame
          AND u.slot IN ('frame', 'legacy_frame')
      ) INTO v_owns;
      IF NOT v_owns THEN
        RAISE EXCEPTION 'Marco no desbloqueado: %', v_frame USING ERRCODE = '42501';
      END IF;
    END IF;

    -- Banner
    IF p_banner IS NOT NULL AND v_banner IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.user_cosmetic_unlocks u
        WHERE u.client_id = v_uid
          AND u.cosmetic_id = v_banner
          AND u.slot IN ('banner', 'legacy_banner')
      ) INTO v_owns;
      IF NOT v_owns THEN
        RAISE EXCEPTION 'Banner no desbloqueado: %', v_banner USING ERRCODE = '42501';
      END IF;
    END IF;

    -- Título
    IF p_title IS NOT NULL AND v_title IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.user_cosmetic_unlocks u
        WHERE u.client_id = v_uid
          AND u.cosmetic_id = v_title
          AND u.slot = 'title'
      ) INTO v_owns;
      IF NOT v_owns THEN
        RAISE EXCEPTION 'Título no desbloqueado: %', v_title USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  UPDATE public.profiles
     SET equipped_color   = v_color,
         equipped_texture = v_texture,
         equipped_frame   = v_frame,
         equipped_banner  = v_banner,
         equipped_title   = v_title
   WHERE id = v_uid;

  RETURN jsonb_build_object(
    'color',   v_color,
    'texture', v_texture,
    'frame',   v_frame,
    'banner',  v_banner,
    'title',   v_title
  );
END;
$$;

REVOKE ALL ON FUNCTION public.equip_cosmetics(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.equip_cosmetics(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ── 11. Marcar desbloqueos / resumen de migración como vistos ────────────────
CREATE OR REPLACE FUNCTION public.mark_unlocks_seen(
  p_cosmetic_ids           TEXT[]  DEFAULT NULL,
  p_mark_migration_summary BOOLEAN DEFAULT false
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado'
      USING ERRCODE = '42501';
  END IF;

  IF p_mark_migration_summary THEN
    UPDATE public.user_cosmetic_unlocks
       SET seen_at = COALESCE(seen_at, now())
     WHERE client_id = v_uid
       AND unlock_source = 'migration_backfill'
       AND seen_at IS NULL;

    UPDATE public.profiles
       SET migration_summary_seen_at = COALESCE(migration_summary_seen_at, now())
     WHERE id = v_uid;
  END IF;

  IF p_cosmetic_ids IS NOT NULL AND array_length(p_cosmetic_ids, 1) IS NOT NULL THEN
    UPDATE public.user_cosmetic_unlocks
       SET seen_at = COALESCE(seen_at, now())
     WHERE client_id = v_uid
       AND cosmetic_id = ANY(p_cosmetic_ids)
       AND seen_at IS NULL;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_unlocks_seen(TEXT[], BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_unlocks_seen(TEXT[], BOOLEAN) TO authenticated;

-- ── 12. Actualizar grant_client_frame para sincronizar user_cosmetic_unlocks ─
CREATE OR REPLACE FUNCTION public.grant_client_frame(
  p_client_id UUID,
  p_frame_id  TEXT
)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid         UUID := auth.uid();
  v_clean_frame TEXT := trim(COALESCE(p_frame_id, ''));
  v_is_coach    BOOLEAN := false;
  v_updated     TEXT[];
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

  INSERT INTO public.user_cosmetic_unlocks (
    client_id, cosmetic_id, slot, unlock_source, source_ref, seen_at
  )
  VALUES (
    p_client_id, v_clean_frame, 'frame', 'coach', v_uid::text, NULL
  )
  ON CONFLICT (client_id, cosmetic_id) DO NOTHING;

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

