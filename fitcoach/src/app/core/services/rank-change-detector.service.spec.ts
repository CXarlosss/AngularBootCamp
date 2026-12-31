import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RankChangeDetectorService } from './rank-change-detector.service';
import { ProgressionService } from './progression.service';
import { RankService } from './rank.service';
import { UnlockCelebrationService } from '../../shared/services/unlock-celebration/unlock-celebration.service';
import { SyncQueueService } from './sync-queue.service';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';
import { OfflineStorageService } from './offline-storage.service';

describe('RankChangeDetectorService (Fase 4 — sin cascadas)', () => {
  let detector: RankChangeDetectorService;
  let celebration: UnlockCelebrationService;
  let mockSb: any;
  let lastWorkoutXpAward: ReturnType<typeof signal<any>>;

  beforeEach(() => {
    localStorage.clear();
    lastWorkoutXpAward = signal<any>(null);

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      maybeSingle: vi.fn(() =>
        Promise.resolve({
          data: { xp_total: 8500, rank_level: 3, days_xp: 180, sets_xp: 520, progress_xp: 7800 },
          error: null,
        })
      ),
      rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    mockSb.client = mockSb;

    TestBed.configureTestingModule({
      providers: [
        RankChangeDetectorService,
        RankService,
        ProgressionService,
        UnlockCelebrationService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal({ id: 'c-1' }), profile: signal({ id: 'c-1', role: 'client' }), loadProfile: vi.fn(() => Promise.resolve()) } },
        { provide: OfflineStorageService, useValue: { getItem: vi.fn(() => Promise.resolve(undefined)), updateItem: vi.fn(() => Promise.resolve()) } },
        { provide: SyncQueueService, useValue: { enqueue: vi.fn(() => Promise.resolve()), lastWorkoutXpAward } },
      ],
    });

    detector = TestBed.inject(RankChangeDetectorService);
    celebration = TestBed.inject(UnlockCelebrationService);
  });

  afterEach(() => {
    detector.reset();
    celebration.dismiss();
  });

  it('opens a SINGLE migration_summary modal without cascading unseenUnlocks or stacking workout promotions', async () => {
    const celebrateSpy = vi.spyOn(celebration, 'celebrate');

    mockSb.rpc.mockResolvedValueOnce({
      data: {
        rank: { xpTotal: 8500, rankLevel: 3, rankDivision: 2, rankId: 'sargento', daysXp: 180, setsXp: 520, progressXp: 7800 },
        equipped: { color: 'color_gris_acero', texture: null, frame: 'silver', banner: null, title: null },
        unlocks: [],
        unseenUnlocks: [
          { id: 'banner_carbono', slot: 'banner', name: 'Carbono', rarity: 'rare', sourceType: 'milestone', requirementLabel: '15 entrenamientos' },
        ],
        migrationSummaryPending: true,
        migrationUnlocks: [
          { id: 'color_verde_oliva', slot: 'color', name: 'Verde oliva', rarity: 'common', sourceType: 'rank', requirementLabel: 'Soldado IV' },
          { id: 'frame_hachas', slot: 'frame', name: 'Hachas', rarity: 'rare', sourceType: 'rank', requirementLabel: 'Sargento II' },
        ],
      },
      error: null,
    });

    await detector.initialize();

    expect(celebrateSpy).toHaveBeenCalledTimes(1);
    expect(celebration.activeUnlock()?.kind).toBe('migration_summary');
    expect(celebration.activeUnlock()?.migrationRewards?.length).toBe(2);

    // Un award concurrente NO apila otro modal sobre el resumen de migración
    detector.handleWorkoutAward({
      xpTotal: 9750,
      rankLevel: 3,
      rankDivision: 3,
      rankId: 'sargento',
      daysXp: 190,
      setsXp: 540,
      progressXp: 9020,
      awardedXp: 1250,
      alreadyAwarded: false,
      promoted: true,
      newUnlocks: [
        { id: 'banner_forja', slot: 'banner', name: 'Forja', rarity: 'legendary', sourceType: 'rank', requirementLabel: 'Sargento I (9.750 XP)' },
      ],
    });

    expect(celebrateSpy).toHaveBeenCalledTimes(1);
    expect(celebration.activeUnlock()?.kind).toBe('migration_summary');
  });

  it('groups multiple new unlocks from a workout promotion into ONE single Ascenso modal', () => {
    detector.handleWorkoutAward({
      xpTotal: 9750,
      rankLevel: 3,
      rankDivision: 3,
      rankId: 'sargento',
      daysXp: 150,
      setsXp: 500,
      progressXp: 9100,
      awardedXp: 300,
      alreadyAwarded: false,
      promoted: true,
      newUnlocks: [
        { id: 'banner_carbono', slot: 'banner', name: 'Carbono', rarity: 'rare', sourceType: 'milestone', requirementLabel: '15 entrenamientos' },
        { id: 'banner_forja', slot: 'banner', name: 'Forja', rarity: 'legendary', sourceType: 'rank', requirementLabel: 'Sargento I (9.750 XP)' },
      ],
    });

    const active = celebration.activeUnlock();
    expect(active?.kind).toBe('promotion');
    expect(active?.rankLabel).toBe('Sargento I');
    expect(active?.primaryReward?.id).toBe('banner_forja');
    expect(active?.extraRewards?.map((r) => r.id)).toEqual(['banner_carbono']);
    expect(active?.unseenIds).toEqual(['banner_forja', 'banner_carbono']);
  });

  it('opens ZERO modals when sprint17a is not applied (legacy fallback)', async () => {
    mockSb.rpc.mockResolvedValueOnce({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find function public.get_progression_snapshot' },
    });

    await detector.initialize();

    expect(celebration.activeUnlock()).toBeNull();
  });

  it('reloads progression when switching user accounts via initialize(userId)', async () => {
    const progression = TestBed.inject(ProgressionService);
    const loadSpy = vi.spyOn(progression, 'load');

    await detector.initialize('user-a');
    await detector.initialize('user-a');
    expect(loadSpy).toHaveBeenCalledTimes(1);
    expect(loadSpy).toHaveBeenCalledWith('user-a');

    await detector.initialize('user-b');
    expect(loadSpy).toHaveBeenCalledTimes(2);
    expect(loadSpy).toHaveBeenLastCalledWith('user-b');
  });
});

