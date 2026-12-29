// src/app/features/client/rank/rank-data.ts
// Capa de compatibilidad delegada en la fuente única de verdad (progression.catalog.ts)

import { RANKS } from '../../../core/services/rank.service';
import { computeRankState, DIVISION_LABELS } from '../../../core/progression/progression.catalog';

export interface RankTier {
  id: string;
  name: string;
  emoji: string;
  frameColor: string;
  frameGlow: string;
  quote: string;
  description: string;
  level: number;
}

export interface Division {
  label: string;
  roman: string;
  xpRequired: number;
}

export const RANK_TIERS: RankTier[] = RANKS.map((r) => ({
  id: r.id,
  name: r.name,
  emoji: r.symbol,
  frameColor: r.color,
  frameGlow: `0 0 24px ${r.color}44`,
  quote: r.quote,
  description: r.title,
  level: r.level,
}));

export const DIVISIONS: Division[] = DIVISION_LABELS.map((roman, idx) => ({
  label: roman,
  roman,
  xpRequired: idx * 250,
}));

export const TIER_XP_THRESHOLD = 1000;

export function getCurrentRankState(totalXp: number): {
  currentTier: RankTier;
  currentDivision: Division;
  nextTier: RankTier | null;
  nextDivision: Division | null;
  progressInTier: number;
  progressToNextDivision: number;
  xpInCurrentTier: number;
  xpToNextTier: number;
  xpToNextDivision: number;
  totalXpForNextTier: number;
} {
  const state = computeRankState(totalXp);
  const currentTier = RANK_TIERS[state.rankLevel] ?? RANK_TIERS[0];
  const nextTier = RANK_TIERS[state.rankLevel + 1] ?? null;

  const span = state.nextRankXp !== null ? state.nextRankXp - state.xpBase : 1;
  const xpInCurrentTier = state.hasDivisions ? Math.max(0, Math.floor(totalXp) - state.xpBase) : 0;
  const currentDivIdx = state.division ?? 3;
  const currentDivision: Division = {
    label: state.divLabel ?? '',
    roman: state.divLabel ?? '',
    xpRequired: state.hasDivisions ? currentDivIdx * state.xpStep : 0,
  };
  const nextDivision: Division | null =
    state.hasDivisions && state.division !== null && state.division < 3
      ? {
          label: DIVISION_LABELS[state.division + 1],
          roman: DIVISION_LABELS[state.division + 1],
          xpRequired: (state.division + 1) * state.xpStep,
        }
      : null;

  const xpToNextTier = state.nextRankXp !== null ? Math.max(0, state.nextRankXp - Math.floor(totalXp)) : 0;
  const totalXpForNextTier = state.nextRankXp ?? state.xpBase;
  const progressInTier = state.hasDivisions ? Math.min(1, Math.max(0, xpInCurrentTier / span)) : 1;
  const progressToNextDivision = state.pct / 100;

  return {
    currentTier,
    currentDivision,
    nextTier,
    nextDivision,
    progressInTier,
    progressToNextDivision,
    xpInCurrentTier,
    xpToNextTier,
    xpToNextDivision: state.xpToNext,
    totalXpForNextTier,
  };
}
