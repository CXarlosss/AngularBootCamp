// src/app/core/progression/progression.models.ts

export type RankId =
  | 'recluta'
  | 'soldado'
  | 'cabo'
  | 'sargento'
  | 'teniente'
  | 'capitan'
  | 'comandante'
  | 'leyenda';

export type DivisionIndex = 0 | 1 | 2 | 3;
export type DivisionLabel = 'IV' | 'III' | 'II' | 'I';

export interface RankTierDef {
  readonly level: number;
  readonly id: RankId;
  readonly name: string;
  readonly xpStart: number;
  readonly nextRankXp: number | null;
  readonly xpStep: number;
  readonly hasDivisions: boolean;
  readonly color: string;
  readonly darkColor: string;
  readonly symbol: string;
}

export interface ComputedRankState {
  rank: RankTierDef;
  rankLevel: number;
  rankId: RankId;
  rankName: string;
  division: DivisionIndex | null;
  divLabel: DivisionLabel | null;
  hasDivisions: boolean;
  xpBase: number;
  xpStep: number;
  nextRankXp: number | null;
  pct: number;
  xpToNext: number;
  nextLabel: string | null;
}

export type CosmeticSlot = 'color' | 'texture' | 'frame' | 'banner' | 'title';
export type StoredCosmeticSlot = CosmeticSlot | 'legacy_frame' | 'legacy_banner';
export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CosmeticSourceType = 'rank' | 'milestone' | 'collection' | 'season_league' | 'coach';
export type CollectionId = 'militar' | 'neon' | 'fantasia';
export type MilestoneMetric = 'days_xp' | 'sets_xp' | 'active_weeks';

export interface CosmeticCatalogItem {
  readonly id: string;
  readonly slot: CosmeticSlot;
  readonly name: string;
  readonly rarity: CosmeticRarity;
  readonly sourceType: CosmeticSourceType;
  readonly collectionId: CollectionId | null;
  readonly requiredRankLevel: number | null;
  readonly requiredDivision: DivisionIndex | null;
  readonly requiredXp: number | null;
  readonly milestoneMetric: MilestoneMetric | null;
  readonly milestoneThreshold: number | null;
  readonly requirementLabel: string;
  readonly sortOrder: number;
}

export interface CollectionMeta {
  readonly id: CollectionId;
  readonly name: string;
  readonly accentColor: string;
  readonly description: string;
}

export type UnlockSource =
  | CosmeticSourceType
  | 'legacy_import'
  | 'migration_backfill';

export interface UserCosmeticUnlock {
  cosmeticId: string;
  slot: StoredCosmeticSlot;
  unlockSource: UnlockSource;
  unlockedAt: string;
  seenAt: string | null;
}

export interface EquippedCosmetics {
  color: string;
  texture: string | null;
  frame: string;
  banner: string | null;
  title: string | null;
  legacyColor?: string | null;
  legacyPattern?: string | null;
}

export interface UnseenCosmeticSummary {
  id: string;
  slot: CosmeticSlot;
  name: string;
  rarity: CosmeticRarity;
  sourceType: CosmeticSourceType;
  requirementLabel: string;
  unlockSource?: UnlockSource;
}

export interface ProgressionRankTotals {
  xpTotal: number;
  rankLevel: number;
  rankDivision: DivisionIndex | null;
  rankId: RankId;
  daysXp: number;
  setsXp: number;
  progressXp: number;
}

export interface ProgressionSnapshot {
  rank: ProgressionRankTotals;
  rankState: Omit<ComputedRankState, 'rank' | 'nextLabel'>;
  equipped: EquippedCosmetics;
  unlocks: UserCosmeticUnlock[];
  unseenUnlocks: UnseenCosmeticSummary[];
  migrationSummaryPending: boolean;
  migrationUnlocks: UnseenCosmeticSummary[];
}

export interface WorkoutXpAwardResult {
  workoutLogId?: string;
  xpTotal: number;
  rankLevel: number;
  rankDivision: DivisionIndex | null;
  rankId: RankId;
  daysXp: number;
  setsXp: number;
  progressXp: number;
  awardedXp: number;
  alreadyAwarded: boolean;
  previousRank?: Omit<ComputedRankState, 'rank' | 'nextLabel'>;
  currentRank?: Omit<ComputedRankState, 'rank' | 'nextLabel'>;
  promoted?: boolean;
  newUnlocks?: UnseenCosmeticSummary[];
}

