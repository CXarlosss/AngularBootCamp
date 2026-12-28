import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  COSMETIC_CATALOG,
  DIVISION_LABELS,
  PROGRESSION_RANKS,
  computeRankState,
  getCosmeticById,
} from './progression.catalog';

describe('Progression Catalog & Rank Calculation (Phase 1)', () => {
  describe('PROGRESSION_RANKS exact specification', () => {
    it('defines 8 ranks from Recluta (0 XP) to Leyenda (45000 XP) with equal 4-part divisions', () => {
      expect(PROGRESSION_RANKS).toHaveLength(8);
      expect(PROGRESSION_RANKS.map((r) => r.name)).toEqual([
        'Recluta',
        'Soldado',
        'Cabo',
        'Sargento',
        'Teniente',
        'Capitán',
        'Comandante',
        'Leyenda',
      ]);

      for (let i = 0; i < PROGRESSION_RANKS.length - 1; i++) {
        const cur = PROGRESSION_RANKS[i];
        const next = PROGRESSION_RANKS[i + 1];
        expect(cur.hasDivisions).toBe(true);
        expect(cur.nextRankXp).toBe(next.xpStart);
        expect((next.xpStart - cur.xpStart) % 4).toBe(0);
        expect(cur.xpStep).toBe((next.xpStart - cur.xpStart) / 4);
      }

      const leyenda = PROGRESSION_RANKS[7];
      expect(leyenda.xpStart).toBe(45000);
      expect(leyenda.hasDivisions).toBe(false);
      expect(leyenda.nextRankXp).toBeNull();
    });

    it('computes exact division boundaries for all ranks and no divisions for Leyenda', () => {
      const cases: Array<{ xp: number; rankId: string; divLabel: string | null; xpToNext: number; nextLabel: string | null }> = [
        { xp: -50,   rankId: 'recluta',    divLabel: 'IV',  xpToNext: 250,  nextLabel: 'Recluta III' },
        { xp: 0,     rankId: 'recluta',    divLabel: 'IV',  xpToNext: 250,  nextLabel: 'Recluta III' },
        { xp: 249,   rankId: 'recluta',    divLabel: 'IV',  xpToNext: 1,    nextLabel: 'Recluta III' },
        { xp: 250,   rankId: 'recluta',    divLabel: 'III', xpToNext: 250,  nextLabel: 'Recluta II' },
        { xp: 500,   rankId: 'recluta',    divLabel: 'II',  xpToNext: 250,  nextLabel: 'Recluta I' },
        { xp: 750,   rankId: 'recluta',    divLabel: 'I',   xpToNext: 250,  nextLabel: 'Soldado IV' },
        { xp: 1000,  rankId: 'soldado',    divLabel: 'IV',  xpToNext: 500,  nextLabel: 'Soldado III' },
        { xp: 1500,  rankId: 'soldado',    divLabel: 'III', xpToNext: 500,  nextLabel: 'Soldado II' },
        { xp: 2000,  rankId: 'soldado',    divLabel: 'II',  xpToNext: 500,  nextLabel: 'Soldado I' },
        { xp: 2500,  rankId: 'soldado',    divLabel: 'I',   xpToNext: 500,  nextLabel: 'Cabo IV' },
        { xp: 3000,  rankId: 'cabo',       divLabel: 'IV',  xpToNext: 750,  nextLabel: 'Cabo III' },
        { xp: 6000,  rankId: 'sargento',   divLabel: 'IV',  xpToNext: 1250, nextLabel: 'Sargento III' },
        { xp: 9750,  rankId: 'sargento',   divLabel: 'I',   xpToNext: 1250, nextLabel: 'Teniente IV' },
        { xp: 11000, rankId: 'teniente',   divLabel: 'IV',  xpToNext: 1750, nextLabel: 'Teniente III' },
        { xp: 18000, rankId: 'capitan',    divLabel: 'IV',  xpToNext: 2500, nextLabel: 'Capitán III' },
        { xp: 25500, rankId: 'capitan',    divLabel: 'I',   xpToNext: 2500, nextLabel: 'Comandante IV' },
        { xp: 28000, rankId: 'comandante', divLabel: 'IV',  xpToNext: 4250, nextLabel: 'Comandante III' },
        { xp: 40750, rankId: 'comandante', divLabel: 'I',   xpToNext: 4250, nextLabel: 'Leyenda' },
        { xp: 44999, rankId: 'comandante', divLabel: 'I',   xpToNext: 1,    nextLabel: 'Leyenda' },
        { xp: 45000, rankId: 'leyenda',    divLabel: null,  xpToNext: 0,    nextLabel: null },
        { xp: 99999, rankId: 'leyenda',    divLabel: null,  xpToNext: 0,    nextLabel: null },
      ];

      for (const tc of cases) {
        const state = computeRankState(tc.xp);
        expect(state.rankId).toBe(tc.rankId);
        expect(state.divLabel).toBe(tc.divLabel);
        expect(state.xpToNext).toBe(tc.xpToNext);
        expect(state.nextLabel).toBe(tc.nextLabel);
      }

      const leyendaState = computeRankState(45000);
      expect(leyendaState.hasDivisions).toBe(false);
      expect(leyendaState.division).toBeNull();
      expect(leyendaState.pct).toBe(100);
    });
  });

  describe('COSMETIC_CATALOG uniqueness & single-source invariants', () => {
    it('enforces globally unique IDs and case-insensitive unique names', () => {
      const ids = new Set<string>();
      const names = new Set<string>();

      for (const item of COSMETIC_CATALOG) {
        expect(ids.has(item.id), `Duplicate cosmetic ID: ${item.id}`).toBe(false);
        ids.add(item.id);

        const normName = item.name.trim().toLowerCase();
        expect(names.has(normName), `Duplicate cosmetic name: ${item.name}`).toBe(false);
        names.add(normName);
      }
    });

    it('enforces exactly ONE unlock source per cosmetic item', () => {
      for (const item of COSMETIC_CATALOG) {
        if (item.sourceType === 'rank') {
          expect(item.requiredRankLevel).not.toBeNull();
          expect(item.requiredXp).not.toBeNull();
          expect(item.milestoneMetric).toBeNull();
          expect(item.collectionId).toBeNull();
        } else if (item.sourceType === 'milestone') {
          expect(item.milestoneMetric).not.toBeNull();
          expect(item.milestoneThreshold).toBeGreaterThan(0);
          expect(item.requiredRankLevel).toBeNull();
          expect(item.requiredXp).toBeNull();
          expect(item.collectionId).toBeNull();
        } else if (item.sourceType === 'collection') {
          expect(item.collectionId).not.toBeNull();
          expect(item.requiredRankLevel).toBeNull();
          expect(item.milestoneMetric).toBeNull();
        }
      }
    });

    it('aligns every rank reward requiredXp with computeRankState(requiredXp)', () => {
      const rankItems = COSMETIC_CATALOG.filter((c) => c.sourceType === 'rank');
      // 7 rangos × 4 divisiones + 2 recompensas de Leyenda = 30
      expect(rankItems).toHaveLength(30);

      for (const item of rankItems) {
        const computed = computeRankState(item.requiredXp!);
        expect(computed.rankLevel).toBe(item.requiredRankLevel);
        expect(computed.division).toBe(item.requiredDivision);

        if (item.requiredDivision !== null) {
          const expectedSlot = (['color', 'texture', 'frame', 'banner'] as const)[item.requiredDivision];
          expect(item.slot).toBe(expectedSlot);
          expect(DIVISION_LABELS[item.requiredDivision]).toBeTruthy();
        }
      }
    });

    it('resolves Forja, Aurora, Dragón, Camuflaje, Carbono, Neón and Holograma cleanly without collisions', () => {
      expect(getCosmeticById('banner_forja')).toMatchObject({ name: 'Forja', rarity: 'legendary', sourceType: 'rank', requiredRankLevel: 3, requiredDivision: 3 });
      expect(getCosmeticById('banner_aurora')).toMatchObject({ name: 'Aurora', rarity: 'epic', sourceType: 'rank', requiredRankLevel: 6, requiredDivision: 3 });
      expect(getCosmeticById('banner_dragon')).toMatchObject({ name: 'Dragón', sourceType: 'rank', requiredRankLevel: 5, requiredDivision: 3 });
      expect(getCosmeticById('banner_escamas_dragon')).toMatchObject({ name: 'Escamas de dragón', sourceType: 'collection', collectionId: 'fantasia' });
      expect(getCosmeticById('texture_camuflaje_tactico')).toMatchObject({ name: 'Camuflaje táctico', slot: 'texture', sourceType: 'rank', requiredRankLevel: 1, requiredDivision: 1 });
      expect(getCosmeticById('banner_camuflaje')).toMatchObject({ name: 'Camuflaje', slot: 'banner', rarity: 'common', sourceType: 'collection', collectionId: 'militar' });
      expect(getCosmeticById('banner_carbono')).toMatchObject({ name: 'Carbono', rarity: 'rare', sourceType: 'milestone', milestoneMetric: 'days_xp', milestoneThreshold: 150 });
      expect(getCosmeticById('banner_neon')).toMatchObject({ name: 'Neón', rarity: 'epic', sourceType: 'milestone', milestoneMetric: 'sets_xp', milestoneThreshold: 500 });
      expect(getCosmeticById('banner_holograma')).toMatchObject({ name: 'Holograma', rarity: 'legendary', sourceType: 'milestone', milestoneMetric: 'active_weeks', milestoneThreshold: 12 });
    });

    it('keeps TypeScript COSMETIC_CATALOG in 1:1 parity with sprint17a SQL seed and keeps sync_rank_unlocks internal', () => {
      const sqlPath = resolve(process.cwd(), 'supabase/migrations/sprint17a_progression_system_additive.sql');
      const sql = readFileSync(sqlPath, 'utf8');

      for (const item of COSMETIC_CATALOG) {
        expect(sql.includes(`'${item.id}'`), `Missing SQL seed for ${item.id}`).toBe(true);
      }

      // Verificar que sync_rank_unlocks NO concede EXECUTE a PUBLIC, anon ni authenticated
      expect(sql).toContain('REVOKE ALL ON FUNCTION public.sync_rank_unlocks(UUID, BOOLEAN, BOOLEAN) FROM PUBLIC, anon, authenticated;');
      expect(sql).not.toMatch(/GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.sync_rank_unlocks/i);

      // Verificar que Fase 1 NO depende de tablas de ligas ni retos semanales
      expect(sql).not.toMatch(/league_seasons|season_league_memberships|weekly_challenges/i);
    });
  });
});

