import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { signal } from '@angular/core';
import { RankService, RANKS, formatRankLabel } from './rank.service';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';
import { OfflineStorageService } from './offline-storage.service';

describe('RankService (Phase 2 — 8 ranks, sprint17a fallback & offline)', () => {
  let service: RankService;
  let mockSb: any;
  let mockAuth: any;
  let cacheStore: Map<string, any>;
  let mockOfflineStorage: {
    getItem: ReturnType<typeof vi.fn>;
    updateItem: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    cacheStore = new Map<string, any>();

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
      rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    mockSb.client = mockSb;

    mockAuth = {
      user: signal({ id: 'test-user-id' }),
      profile: signal({ id: 'test-user-id', full_name: 'Test Athlete' }),
    };

    mockOfflineStorage = {
      getItem: vi.fn((_store: string, key: string) => Promise.resolve(cacheStore.get(key))),
      updateItem: vi.fn((_store: string, item: any) => {
        cacheStore.set(item.userId, item);
        return Promise.resolve(item.userId);
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        RankService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: mockAuth },
        { provide: OfflineStorageService, useValue: mockOfflineStorage },
      ],
    });

    service = TestBed.inject(RankService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes the 8 approved ranks from Recluta to Leyenda', () => {
    expect(RANKS).toHaveLength(8);
    expect(RANKS.map((r) => r.id)).toEqual([
      'recluta',
      'soldado',
      'cabo',
      'sargento',
      'teniente',
      'capitan',
      'comandante',
      'leyenda',
    ]);
  });

  describe('calcFullRank', () => {
    it('calculates Recluta IV at 0 XP and Recluta III at 250 XP', () => {
      const r0 = service.calcFullRank(0);
      expect(r0.rank.id).toBe('recluta');
      expect(r0.divLabel).toBe('IV');
      expect(r0.xpToNext).toBe(250);
      expect(r0.nextLabel).toBe('Recluta III');

      const r250 = service.calcFullRank(250);
      expect(r250.rank.id).toBe('recluta');
      expect(r250.divLabel).toBe('III');
      expect(r250.division).toBe(1);
    });

    it('calculates Soldado IV at 1000 XP and Sargento I at 9750 XP', () => {
      const s = service.calcFullRank(1000);
      expect(s.rank.id).toBe('soldado');
      expect(s.rank.level).toBe(1);
      expect(s.divLabel).toBe('IV');
      expect(formatRankLabel(s)).toBe('Soldado IV');

      const sg = service.calcFullRank(9750);
      expect(sg.rank.id).toBe('sargento');
      expect(sg.divLabel).toBe('I');
      expect(sg.nextLabel).toBe('Teniente IV');
    });

    it('calculates Leyenda at 45000+ XP with NO divisions', () => {
      const l = service.calcFullRank(45000);
      expect(l.rank.id).toBe('leyenda');
      expect(l.rank.level).toBe(7);
      expect(l.hasDivisions).toBe(false);
      expect(l.division).toBeNull();
      expect(l.divLabel).toBeNull();
      expect(l.pct).toBe(100);
      expect(l.xpToNext).toBe(0);
      expect(l.nextLabel).toBeNull();
      expect(formatRankLabel(l)).toBe('Leyenda');
    });
  });

  describe('sprint17a optionality & offline resilience', () => {
    it('works cleanly against a pre-sprint17a DB (no sprint17a columns required) and caches to IndexedDB', async () => {
      mockSb.maybeSingle.mockResolvedValueOnce({
        data: {
          xp_total: 6500,
          rank_level: 3, // columna legacy pre-sprint17a
          days_xp: 120,
          sets_xp: 380,
          progress_xp: 6000,
        },
        error: null,
      });

      await service.load('test-user-id');

      // Debe consultar únicamente columnas base compatibles con sprint11a/16a
      expect(mockSb.select).toHaveBeenCalledWith('xp_total, rank_level, days_xp, sets_xp, progress_xp');
      expect(service.athleteRank()?.xpTotal).toBe(6500);
      expect(service.fullRank()?.rank.id).toBe('sargento');
      expect(service.fullRank()?.divLabel).toBe('IV');
      expect(service.isOfflineSnapshot()).toBe(false);
      expect(cacheStore.get('test-user-id')?.rank?.xpTotal).toBe(6500);
    });

    it('hydrates from progression_cache when offline without losing XP', async () => {
      cacheStore.set('test-user-id', {
        userId: 'test-user-id',
        cachedAt: Date.now() - 5000,
        rank: {
          xpTotal: 1450,
          rankLevel: 1,
          daysXp: 120,
          setsXp: 880,
          progressXp: 450,
        },
      });

      const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

      await service.load('test-user-id');

      expect(mockSb.from).not.toHaveBeenCalled();
      expect(service.isOfflineSnapshot()).toBe(true);
      expect(service.athleteRank()?.xpTotal).toBe(1450);
      expect(service.fullRank()?.rank.id).toBe('soldado');
      expect(service.fullRank()?.divLabel).toBe('IV');

      onLineSpy.mockRestore();
    });

    it('falls back to cached rank when Supabase query fails due to transient network error', async () => {
      cacheStore.set('test-user-id', {
        userId: 'test-user-id',
        cachedAt: Date.now(),
        rank: { xpTotal: 3200, rankLevel: 2, daysXp: 100, setsXp: 200, progressXp: 2900 },
      });
      mockSb.maybeSingle.mockRejectedValueOnce(new Error('Failed to fetch'));

      await service.load('test-user-id');

      expect(service.isOfflineSnapshot()).toBe(true);
      expect(service.athleteRank()?.xpTotal).toBe(3200);
      expect(service.fullRank()?.rank.id).toBe('cabo');
    });
  });

  describe('awardWorkoutXP', () => {
    it('supports pre-sprint17a award_workout_xp payload and updates rank + cache', async () => {
      const legacyRpcPayload = {
        xpTotal: 262,
        rankLevel: 0,
        daysXp: 10,
        setsXp: 2,
        progressXp: 250,
        awardedXp: 262,
        alreadyAwarded: false,
      };

      mockSb.rpc.mockResolvedValueOnce({ data: legacyRpcPayload, error: null });

      service.athleteRank.set({
        xpTotal: 0,
        rankLevel: 0,
        daysXp: 0,
        setsXp: 0,
        progressXp: 0,
      });

      await service.awardWorkoutXP('workout-uuid-1');

      expect(mockSb.rpc).toHaveBeenCalledWith('award_workout_xp', {
        p_workout_log_id: 'workout-uuid-1',
      });
      expect(service.athleteRank()?.xpTotal).toBe(262);
      expect(service.fullRank()?.rank.id).toBe('recluta');
      expect(service.fullRank()?.divLabel).toBe('III');
      expect(service.rankedUp()).toBe('Recluta III');
      expect(cacheStore.get('test-user-id')?.rank?.xpTotal).toBe(262);
    });

    it('returns approved cosmetic rewards per rank from COSMETIC_CATALOG', () => {
      const soldadoRewards = service.getRewardsForRank(1);
      expect(soldadoRewards.map((r) => r.name)).toEqual([
        'Verde oliva',
        'Camuflaje táctico',
        'Placas',
        'Trinchera',
      ]);

      const leyendaRewards = service.getRewardsForRank(7);
      expect(leyendaRewards.map((r) => r.name)).toEqual([
        'Marco holográfico',
        'Leyenda',
      ]);
    });
  });
});
