import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { signal } from '@angular/core';
import { ProgressionService } from './progression.service';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';
import { RankService } from './rank.service';
import { OfflineStorageService } from './offline-storage.service';
import { SyncQueueService } from './sync-queue.service';

describe('ProgressionService (Editor cosmetics & equip_cosmetics)', () => {
  let service: ProgressionService;
  let mockSb: any;
  let mockAuth: any;
  let mockRank: any;
  let mockSyncQueue: any;
  let cacheStore: Map<string, any>;

  beforeEach(() => {
    cacheStore = new Map<string, any>();

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      update: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
      rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    mockSb.client = mockSb;

    mockAuth = {
      user: signal({ id: 'client-1' }),
      profile: signal({ id: 'client-1', fullName: 'Atleta Demo', role: 'client' }),
      loadProfile: vi.fn(() => Promise.resolve()),
    };

    mockRank = {
      athleteRank: signal({ xpTotal: 2200, rankLevel: 1, daysXp: 120, setsXp: 480, progressXp: 1600 }),
      load: vi.fn(() => Promise.resolve()),
    };

    const mockOffline = {
      getItem: vi.fn((_store: string, key: string) => Promise.resolve(cacheStore.get(key))),
      updateItem: vi.fn((_store: string, item: any) => {
        cacheStore.set(item.userId, item);
        return Promise.resolve(item.userId);
      }),
    };

    mockSyncQueue = {
      enqueue: vi.fn(() => Promise.resolve()),
    };

    TestBed.configureTestingModule({
      providers: [
        ProgressionService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: mockAuth },
        { provide: RankService, useValue: mockRank },
        { provide: OfflineStorageService, useValue: mockOffline },
        { provide: SyncQueueService, useValue: mockSyncQueue },
      ],
    });

    service = TestBed.inject(ProgressionService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads snapshot from get_progression_snapshot and marks legacy unlocks as Legado', async () => {
    mockSb.rpc.mockResolvedValueOnce({
      data: {
        rank: { xpTotal: 2200, rankLevel: 1, rankDivision: 2, rankId: 'soldado', daysXp: 120, setsXp: 480, progressXp: 1600 },
        equipped: { color: 'color_verde_oliva', texture: 'texture_malla', frame: 'gold', banner: null, title: null },
        unlocks: [
          { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
          { cosmeticId: 'color_verde_oliva', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
          { cosmeticId: 'texture_malla', slot: 'texture', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
          { cosmeticId: 'gold', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
          { cosmeticId: 'c5', slot: 'legacy_banner', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
        ],
        unseenUnlocks: [],
        migrationSummaryPending: false,
        migrationUnlocks: [],
      },
      error: null,
    });

    await service.load('client-1');

    const frames = service.getItemsForTab('frame');
    const legacyGold = frames.find((f) => f.id === 'gold');
    expect(legacyGold).toMatchObject({ name: 'Dorado', isLegacy: true, unlocked: true });

    const colors = service.getItemsForTab('color');
    const legacyC5 = colors.find((c) => c.id === 'c5');
    expect(legacyC5).toMatchObject({ name: 'Dorado Real', isLegacy: true, unlocked: true });
  });

  it('calls equip_cosmetics RPC with normalized payload and refuses locked items', async () => {
    service.unlocks.set([
      { cosmeticId: 'color_verde_oliva', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
      { cosmeticId: 'frame_chapa', slot: 'frame', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
    ]);

    mockSb.rpc.mockResolvedValueOnce({
      data: { color: 'color_verde_oliva', texture: null, frame: 'frame_chapa', banner: null, title: null },
      error: null,
    });

    await service.equipCosmetics({
      color: 'color_verde_oliva',
      texture: null,
      frame: 'frame_chapa',
      banner: null,
    });

    expect(mockSb.rpc).toHaveBeenCalledWith('equip_cosmetics', {
      p_color: 'color_verde_oliva',
      p_texture: '',
      p_frame: 'frame_chapa',
      p_banner: '',
      p_title: '',
    });

    await expect(
      service.equipCosmetics({
        color: 'color_gris_acero',
        texture: null,
        frame: 'frame_holografico',
        banner: null,
      })
    ).rejects.toThrow('Elemento bloqueado');
  });

  it('falls back cleanly when sprint17a is not applied yet (42883) without inventing unlocks or progress', async () => {
    mockSb.rpc.mockResolvedValueOnce({ data: null, error: { code: '42883', message: 'function does not exist' } });
    mockSb.maybeSingle.mockResolvedValueOnce({
      data: {
        role: 'client',
        equipped_frame: 'silver',
        unlocked_frames: ['silver', 'fav_coach'],
        banner_color: 'c2',
        banner_pattern: 'p1',
        unlocked_banners: ['c2', 'p1'],
      },
      error: null,
    });

    await service.load('client-1');

    expect(service.usingLegacyFallback()).toBe(true);
    // Solo los ítems reales guardados en BD (Legado) + color base están desbloqueados
    expect(service.isUnlocked('color_gris_acero')).toBe(true);
    expect(service.isUnlocked('silver')).toBe(true);
    expect(service.isUnlocked('fav_coach')).toBe(true);
    expect(service.isUnlocked('c2')).toBe(true);
    // Nunca inventa desbloqueos de rango ni hitos sin sprint17a
    expect(service.isUnlocked('color_verde_oliva')).toBe(false);
    expect(service.isUnlocked('banner_carbono')).toBe(false);
    expect(service.isUnlocked('frame_holografico')).toBe(false);
    // Nunca inventa barras de progreso sin sprint17a
    const rewards = service.getAllRewards();
    expect(rewards.every((r) => r.progress === null)).toBe(true);
  });

  it('computes real server-backed progress in getAllRewards when sprint17a is applied and never invents active_weeks or collection progress', async () => {
    mockSb.rpc.mockResolvedValueOnce({
      data: {
        rank: { xpTotal: 2200, rankLevel: 1, rankDivision: 2, rankId: 'soldado', daysXp: 120, setsXp: 480, progressXp: 1600 },
        equipped: { color: 'color_verde_oliva', texture: null, frame: 'none', banner: null, title: null },
        unlocks: [
          { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
          { cosmeticId: 'color_verde_oliva', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
        ],
        unseenUnlocks: [],
        migrationSummaryPending: false,
        migrationUnlocks: [],
      },
      error: null,
    });

    await service.load('client-1');

    const rewards = service.getAllRewards();
    const carbono = rewards.find((r) => r.id === 'banner_carbono')!;
    const neon = rewards.find((r) => r.id === 'banner_neon')!;
    const holograma = rewards.find((r) => r.id === 'banner_holograma')!;
    const camuflaje = rewards.find((r) => r.id === 'banner_camuflaje')!;

    expect(carbono.progress).toMatchObject({ current: 12, target: 15 });
    expect(neon.progress).toMatchObject({ current: 480, target: 500 });
    expect(holograma.progress).toBeNull();
    expect(camuflaje.progress).toBeNull();
  });

  it('enqueues cosmetic_equip when saving offline with sprint17a available and reports queuedOffline', async () => {
    service.unlocks.set([
      { cosmeticId: 'color_verde_oliva', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
    ]);
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    const res = await service.equipCosmetics({
      color: 'color_verde_oliva',
      texture: null,
      frame: 'none',
      banner: null,
    });

    expect(res.queuedOffline).toBe(true);
    expect(mockSyncQueue.enqueue).toHaveBeenCalledWith('cosmetic_equip', expect.objectContaining({
      color: 'color_verde_oliva',
      frame: 'none',
    }));

    onLineSpy.mockRestore();
  });

  it('refuses false save and never enqueues when sprint17a is not applied (PGRST202 / 42883)', async () => {
    const initialEquipped = {
      color: 'color_gris_acero',
      texture: null,
      frame: 'silver',
      banner: null,
      title: null,
      legacyColor: 'c2',
      legacyPattern: 'p1',
    };
    service.equipped.set(initialEquipped);
    service.unlocks.set([
      { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
      { cosmeticId: 'color_verde_oliva', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
      { cosmeticId: 'silver', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
    ]);
    cacheStore.set('client-1', { userId: 'client-1', equipped: initialEquipped, unlocks: service.unlocks(), isCoach: false });

    // Caso 1: Online, RPC equip_cosmetics ausente en servidor (PGRST202)
    mockSb.rpc.mockResolvedValueOnce({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function public.equip_cosmetics in the schema cache' },
    });

    await expect(
      service.equipCosmetics({
        color: 'color_verde_oliva',
        texture: null,
        frame: 'silver',
        banner: null,
      })
    ).rejects.toThrow(/sprint17a/i);

    expect(service.usingLegacyFallback()).toBe(true);
    expect(service.equipped()).toEqual(initialEquipped);
    expect(cacheStore.get('client-1')?.equipped).toEqual(initialEquipped);
    expect(mockSb.update).not.toHaveBeenCalled();
    expect(mockSyncQueue.enqueue).not.toHaveBeenCalled();

    // Caso 2: Offline cuando ya se sabe que sprint17a no está aplicada -> tampoco encola ni simula guardado
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(
      service.equipCosmetics({
        color: 'color_verde_oliva',
        texture: null,
        frame: 'silver',
        banner: null,
      })
    ).rejects.toThrow(/sprint17a/i);

    expect(service.equipped()).toEqual(initialEquipped);
    expect(mockSyncQueue.enqueue).not.toHaveBeenCalled();
    onLineSpy.mockRestore();
  });
});

