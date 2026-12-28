// src/app/core/progression/progression.catalog.ts
// Fuente única de verdad (espejo 1:1 de sprint17a_progression_system_additive.sql)

import {
  CollectionId,
  CollectionMeta,
  ComputedRankState,
  CosmeticCatalogItem,
  DivisionIndex,
  DivisionLabel,
  RankTierDef,
} from './progression.models';

export const DIVISION_LABELS: readonly DivisionLabel[] = ['IV', 'III', 'II', 'I'] as const;

export const PROGRESSION_RANKS: readonly RankTierDef[] = [
  {
    level: 0,
    id: 'recluta',
    name: 'Recluta',
    xpStart: 0,
    nextRankXp: 1000,
    xpStep: 250,
    hasDivisions: true,
    color: '#A1A1AA',
    darkColor: '#3F3F46',
    symbol: '★',
  },
  {
    level: 1,
    id: 'soldado',
    name: 'Soldado',
    xpStart: 1000,
    nextRankXp: 3000,
    xpStep: 500,
    hasDivisions: true,
    color: '#A3B86C',
    darkColor: '#3F4A24',
    symbol: '★★',
  },
  {
    level: 2,
    id: 'cabo',
    name: 'Cabo',
    xpStart: 3000,
    nextRankXp: 6000,
    xpStep: 750,
    hasDivisions: true,
    color: '#CBD5E1',
    darkColor: '#475569',
    symbol: '▲',
  },
  {
    level: 3,
    id: 'sargento',
    name: 'Sargento',
    xpStart: 6000,
    nextRankXp: 11000,
    xpStep: 1250,
    hasDivisions: true,
    color: '#E8A468',
    darkColor: '#7C3F16',
    symbol: '▲▲',
  },
  {
    level: 4,
    id: 'teniente',
    name: 'Teniente',
    xpStart: 11000,
    nextRankXp: 18000,
    xpStep: 1750,
    hasDivisions: true,
    color: '#F1F5F9',
    darkColor: '#64748B',
    symbol: '◆',
  },
  {
    level: 5,
    id: 'capitan',
    name: 'Capitán',
    xpStart: 18000,
    nextRankXp: 28000,
    xpStep: 2500,
    hasDivisions: true,
    color: '#FACC15',
    darkColor: '#854D0E',
    symbol: '◆◆',
  },
  {
    level: 6,
    id: 'comandante',
    name: 'Comandante',
    xpStart: 28000,
    nextRankXp: 45000,
    xpStep: 4250,
    hasDivisions: true,
    color: '#22D3EE',
    darkColor: '#6D28D9',
    symbol: '✦',
  },
  {
    level: 7,
    id: 'leyenda',
    name: 'Leyenda',
    xpStart: 45000,
    nextRankXp: null,
    xpStep: 0,
    hasDivisions: false,
    color: '#F0ABFC',
    darkColor: '#10B981',
    symbol: '♛',
  },
] as const;

export const COSMETIC_COLLECTIONS: Record<CollectionId, CollectionMeta> = {
  militar: {
    id: 'militar',
    name: 'Militar',
    accentColor: '#A3B86C',
    description: 'Acabados tácticos obtenidos por retos semanales y ligas.',
  },
  neon: {
    id: 'neon',
    name: 'Neón',
    accentColor: '#22D3EE',
    description: 'Estética sintética de alto contraste obtenida por retos y ligas.',
  },
  fantasia: {
    id: 'fantasia',
    name: 'Fantasía',
    accentColor: '#F0ABFC',
    description: 'Banners míticos reservados a retos avanzados y ligas.',
  },
};

export const COSMETIC_CATALOG: readonly CosmeticCatalogItem[] = [
  // ── RECLUTA (Nivel 0) ──────────────────────────────────────────────────────
  {
    id: 'color_gris_acero', slot: 'color', name: 'Gris acero', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 0, requiredDivision: 0, requiredXp: 0,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Recluta IV (0 XP)', sortOrder: 10,
  },
  {
    id: 'texture_malla', slot: 'texture', name: 'Malla', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 0, requiredDivision: 1, requiredXp: 250,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Recluta III (250 XP)', sortOrder: 11,
  },
  {
    id: 'frame_chapa', slot: 'frame', name: 'Chapa', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 0, requiredDivision: 2, requiredXp: 500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Recluta II (500 XP)', sortOrder: 12,
  },
  {
    id: 'banner_primer_paso', slot: 'banner', name: 'Primer paso', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 0, requiredDivision: 3, requiredXp: 750,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Recluta I (750 XP)', sortOrder: 13,
  },

  // ── SOLDADO (Nivel 1) ──────────────────────────────────────────────────────
  {
    id: 'color_verde_oliva', slot: 'color', name: 'Verde oliva', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 1, requiredDivision: 0, requiredXp: 1000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Soldado IV (1.000 XP)', sortOrder: 20,
  },
  {
    id: 'texture_camuflaje_tactico', slot: 'texture', name: 'Camuflaje táctico', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 1, requiredDivision: 1, requiredXp: 1500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Soldado III (1.500 XP)', sortOrder: 21,
  },
  {
    id: 'frame_placas', slot: 'frame', name: 'Placas', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 1, requiredDivision: 2, requiredXp: 2000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Soldado II (2.000 XP)', sortOrder: 22,
  },
  {
    id: 'banner_trinchera', slot: 'banner', name: 'Trinchera', rarity: 'common',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 1, requiredDivision: 3, requiredXp: 2500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Soldado I (2.500 XP)', sortOrder: 23,
  },

  // ── CABO (Nivel 2) ─────────────────────────────────────────────────────────
  {
    id: 'color_cromo', slot: 'color', name: 'Cromo', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 2, requiredDivision: 0, requiredXp: 3000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Cabo IV (3.000 XP)', sortOrder: 30,
  },
  {
    id: 'texture_metal_cepillado', slot: 'texture', name: 'Metal cepillado', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 2, requiredDivision: 1, requiredXp: 3750,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Cabo III (3.750 XP)', sortOrder: 31,
  },
  {
    id: 'frame_remaches', slot: 'frame', name: 'Remaches', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 2, requiredDivision: 2, requiredXp: 4500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Cabo II (4.500 XP)', sortOrder: 32,
  },
  {
    id: 'banner_blindado', slot: 'banner', name: 'Blindado', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 2, requiredDivision: 3, requiredXp: 5250,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Cabo I (5.250 XP)', sortOrder: 33,
  },

  // ── SARGENTO (Nivel 3) ─────────────────────────────────────────────────────
  {
    id: 'color_bronce', slot: 'color', name: 'Bronce', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 3, requiredDivision: 0, requiredXp: 6000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Sargento IV (6.000 XP)', sortOrder: 40,
  },
  {
    id: 'texture_cuero', slot: 'texture', name: 'Cuero', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 3, requiredDivision: 1, requiredXp: 7250,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Sargento III (7.250 XP)', sortOrder: 41,
  },
  {
    id: 'frame_hachas', slot: 'frame', name: 'Hachas', rarity: 'rare',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 3, requiredDivision: 2, requiredXp: 8500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Sargento II (8.500 XP)', sortOrder: 42,
  },
  {
    id: 'banner_forja', slot: 'banner', name: 'Forja', rarity: 'legendary',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 3, requiredDivision: 3, requiredXp: 9750,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Sargento I (9.750 XP)', sortOrder: 43,
  },

  // ── TENIENTE (Nivel 4) ─────────────────────────────────────────────────────
  {
    id: 'color_plata_lunar', slot: 'color', name: 'Plata lunar', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 4, requiredDivision: 0, requiredXp: 11000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Teniente IV (11.000 XP)', sortOrder: 50,
  },
  {
    id: 'texture_runas', slot: 'texture', name: 'Runas', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 4, requiredDivision: 1, requiredXp: 12750,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Teniente III (12.750 XP)', sortOrder: 51,
  },
  {
    id: 'frame_alas', slot: 'frame', name: 'Alas', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 4, requiredDivision: 2, requiredXp: 14500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Teniente II (14.500 XP)', sortOrder: 52,
  },
  {
    id: 'banner_guardian', slot: 'banner', name: 'Guardián', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 4, requiredDivision: 3, requiredXp: 16250,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Teniente I (16.250 XP)', sortOrder: 53,
  },

  // ── CAPITÁN (Nivel 5) ──────────────────────────────────────────────────────
  {
    id: 'color_oro_real', slot: 'color', name: 'Oro real', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 5, requiredDivision: 0, requiredXp: 18000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Capitán IV (18.000 XP)', sortOrder: 60,
  },
  {
    id: 'texture_filigrana', slot: 'texture', name: 'Filigrana', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 5, requiredDivision: 1, requiredXp: 20500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Capitán III (20.500 XP)', sortOrder: 61,
  },
  {
    id: 'frame_corona', slot: 'frame', name: 'Corona', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 5, requiredDivision: 2, requiredXp: 23000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Capitán II (23.000 XP)', sortOrder: 62,
  },
  {
    id: 'banner_dragon', slot: 'banner', name: 'Dragón', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 5, requiredDivision: 3, requiredXp: 25500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Capitán I (25.500 XP)', sortOrder: 63,
  },

  // ── COMANDANTE (Nivel 6) ───────────────────────────────────────────────────
  {
    id: 'color_cian_electrico', slot: 'color', name: 'Cian eléctrico', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 6, requiredDivision: 0, requiredXp: 28000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Comandante IV (28.000 XP)', sortOrder: 70,
  },
  {
    id: 'texture_circuitos', slot: 'texture', name: 'Circuitos', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 6, requiredDivision: 1, requiredXp: 32250,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Comandante III (32.250 XP)', sortOrder: 71,
  },
  {
    id: 'frame_halo_neon', slot: 'frame', name: 'Halo neón', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 6, requiredDivision: 2, requiredXp: 36500,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Comandante II (36.500 XP)', sortOrder: 72,
  },
  {
    id: 'banner_aurora', slot: 'banner', name: 'Aurora', rarity: 'epic',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 6, requiredDivision: 3, requiredXp: 40750,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Comandante I (40.750 XP)', sortOrder: 73,
  },

  // ── LEYENDA (Nivel 7, sin divisiones) ──────────────────────────────────────
  {
    id: 'frame_holografico', slot: 'frame', name: 'Marco holográfico', rarity: 'legendary',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 7, requiredDivision: null, requiredXp: 45000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Leyenda (45.000 XP)', sortOrder: 80,
  },
  {
    id: 'title_leyenda', slot: 'title', name: 'Leyenda', rarity: 'legendary',
    sourceType: 'rank', collectionId: null, requiredRankLevel: 7, requiredDivision: null, requiredXp: 45000,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Leyenda (45.000 XP)', sortOrder: 81,
  },

  // ── BANNERS DE HITOS DE ENTRENAMIENTO (servidor, sin ligas ni retos) ───────
  {
    id: 'banner_carbono', slot: 'banner', name: 'Carbono', rarity: 'rare',
    sourceType: 'milestone', collectionId: null, requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: 'days_xp', milestoneThreshold: 150, requirementLabel: '15 entrenamientos completados', sortOrder: 100,
  },
  {
    id: 'banner_neon', slot: 'banner', name: 'Neón', rarity: 'epic',
    sourceType: 'milestone', collectionId: null, requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: 'sets_xp', milestoneThreshold: 500, requirementLabel: '500 series válidas registradas', sortOrder: 101,
  },
  {
    id: 'banner_holograma', slot: 'banner', name: 'Holograma', rarity: 'legendary',
    sourceType: 'milestone', collectionId: null, requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: 'active_weeks', milestoneThreshold: 12, requirementLabel: '12 semanas distintas entrenando (≥ 2 días/sem)', sortOrder: 102,
  },

  // ── COLECCIONES (desbloqueo conectado en Fase 5 por retos y ligas) ─────────
  {
    id: 'banner_camuflaje', slot: 'banner', name: 'Camuflaje', rarity: 'common',
    sourceType: 'collection', collectionId: 'militar', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Militar · Reto semanal', sortOrder: 200,
  },
  {
    id: 'banner_blindaje', slot: 'banner', name: 'Blindaje', rarity: 'rare',
    sourceType: 'collection', collectionId: 'militar', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Militar · Reto semanal', sortOrder: 201,
  },
  {
    id: 'banner_alerta', slot: 'banner', name: 'Alerta', rarity: 'rare',
    sourceType: 'collection', collectionId: 'militar', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Militar · Liga de temporada', sortOrder: 202,
  },
  {
    id: 'banner_reticula_cian', slot: 'banner', name: 'Retícula cian', rarity: 'rare',
    sourceType: 'collection', collectionId: 'neon', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Neón · Reto semanal', sortOrder: 210,
  },
  {
    id: 'banner_ocaso', slot: 'banner', name: 'Ocaso', rarity: 'epic',
    sourceType: 'collection', collectionId: 'neon', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Neón · Reto semanal', sortOrder: 211,
  },
  {
    id: 'banner_pulso', slot: 'banner', name: 'Pulso', rarity: 'epic',
    sourceType: 'collection', collectionId: 'neon', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Neón · Liga de temporada', sortOrder: 212,
  },
  {
    id: 'banner_escamas_dragon', slot: 'banner', name: 'Escamas de dragón', rarity: 'epic',
    sourceType: 'collection', collectionId: 'fantasia', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Fantasía · Reto semanal', sortOrder: 220,
  },
  {
    id: 'banner_arcano', slot: 'banner', name: 'Arcano', rarity: 'epic',
    sourceType: 'collection', collectionId: 'fantasia', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Fantasía · Liga de temporada', sortOrder: 221,
  },
  {
    id: 'banner_fenix', slot: 'banner', name: 'Fénix', rarity: 'legendary',
    sourceType: 'collection', collectionId: 'fantasia', requiredRankLevel: null, requiredDivision: null, requiredXp: null,
    milestoneMetric: null, milestoneThreshold: null, requirementLabel: 'Colección Fantasía · Liga de temporada', sortOrder: 222,
  },
] as const;

export function computeRankState(rawXp: number): ComputedRankState {
  const xp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0));

  let rankIndex = 0;
  for (let i = PROGRESSION_RANKS.length - 1; i >= 0; i--) {
    if (xp >= PROGRESSION_RANKS[i].xpStart) {
      rankIndex = i;
      break;
    }
  }

  const rank = PROGRESSION_RANKS[rankIndex];

  if (!rank.hasDivisions) {
    return {
      rank,
      rankLevel: rank.level,
      rankId: rank.id,
      rankName: rank.name,
      division: null,
      divLabel: null,
      hasDivisions: false,
      xpBase: rank.xpStart,
      xpStep: 0,
      nextRankXp: null,
      pct: 100,
      xpToNext: 0,
      nextLabel: null,
    };
  }

  const rel = xp - rank.xpStart;
  const division = Math.min(3, Math.floor(rel / rank.xpStep)) as DivisionIndex;
  const divLabel = DIVISION_LABELS[division];
  const xpInDiv = rel - division * rank.xpStep;
  const pct = Math.min(100, Math.max(0, Math.round((xpInDiv / rank.xpStep) * 100)));
  const xpToNext = Math.max(0, rank.xpStep - xpInDiv);

  let nextLabel: string | null = null;
  if (division < 3) {
    nextLabel = `${rank.name} ${DIVISION_LABELS[division + 1]}`;
  } else if (rankIndex < PROGRESSION_RANKS.length - 1) {
    const nextRank = PROGRESSION_RANKS[rankIndex + 1];
    nextLabel = nextRank.hasDivisions ? `${nextRank.name} IV` : nextRank.name;
  }

  return {
    rank,
    rankLevel: rank.level,
    rankId: rank.id,
    rankName: rank.name,
    division,
    divLabel,
    hasDivisions: true,
    xpBase: rank.xpStart,
    xpStep: rank.xpStep,
    nextRankXp: rank.nextRankXp,
    pct,
    xpToNext,
    nextLabel,
  };
}

export function getCosmeticById(id: string): CosmeticCatalogItem | undefined {
  return COSMETIC_CATALOG.find((item) => item.id === id);
}

