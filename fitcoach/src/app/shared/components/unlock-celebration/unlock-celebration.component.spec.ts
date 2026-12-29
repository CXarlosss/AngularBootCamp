import * as ngCore from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { UnlockCelebrationComponent } from './unlock-celebration.component';
import { UnlockCelebrationService } from '../../services/unlock-celebration/unlock-celebration.service';
import { ProgressionService } from '../../../core/services/progression.service';
import { RankService } from '../../../core/services/rank.service';
import { ProfileService } from '../../../features/client/profile/profile.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../services/toast/toast.service';
import { SupabaseService } from '../../../core/supabase.service';
import { OfflineStorageService } from '../../../core/services/offline-storage.service';
import { SyncQueueService } from '../../../core/services/sync-queue.service';
import { FcIconComponent } from '../icon/fc-icon.component';

describe('UnlockCelebrationComponent (Fase 4 — Ascenso y Resumen de Migración)', () => {
  let svc: UnlockCelebrationService;
  let progression: ProgressionService;
  let mockSb: any;
  let mockToast: { success: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let mockSyncQueue: { enqueue: ReturnType<typeof vi.fn> };

  const mockMatchMedia = (reduced: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: reduced && query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  };

  beforeEach(async () => {
    localStorage.clear();
    mockMatchMedia(false);

    const resolveResources = (ngCore as Record<string, any>)['\u0275resolveComponentResources'];
    if (typeof resolveResources === 'function') {
      await resolveResources(() => Promise.resolve(''));
    }

    mockToast = { success: vi.fn(), info: vi.fn(), error: vi.fn() };
    mockSyncQueue = { enqueue: vi.fn(() => Promise.resolve()) };

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      single: vi.fn(() => Promise.resolve({ data: { id: 'c-1', full_name: 'Carlos Atleta' }, error: null })),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
      channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
      removeChannel: vi.fn(),
      rpc: vi.fn((fn: string) => {
        if (fn === 'equip_cosmetics') {
          return Promise.resolve({
            data: { color: 'color_bronce', texture: null, frame: 'frame_hachas', banner: 'banner_forja', title: null },
            error: null,
          });
        }
        return Promise.resolve({ data: null, error: null });
      }),
    };
    mockSb.client = mockSb;

    await TestBed.configureTestingModule({
      imports: [UnlockCelebrationComponent],
      providers: [
        provideRouter([]),
        RankService,
        ProgressionService,
        UnlockCelebrationService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal({ id: 'c-1' }), profile: signal({ id: 'c-1', fullName: 'Carlos Atleta', role: 'client' }), loadProfile: vi.fn(() => Promise.resolve()) } },
        { provide: ProfileService, useValue: { profile: signal({ id: 'c-1', full_name: 'Carlos Atleta' }), load: vi.fn(() => Promise.resolve(null)) } },
        { provide: OfflineStorageService, useValue: { getItem: vi.fn(() => Promise.resolve(undefined)), updateItem: vi.fn(() => Promise.resolve()) } },
        { provide: SyncQueueService, useValue: mockSyncQueue },
        { provide: ToastService, useValue: mockToast },
      ],
    })
      .overrideComponent(UnlockCelebrationComponent, {
        remove: { imports: [FcIconComponent], styleUrl: './unlock-celebration.component.scss' },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();

    svc = TestBed.inject(UnlockCelebrationService);
    progression = TestBed.inject(ProgressionService);
    progression.unlocks.set([
      { cosmeticId: 'banner_forja', slot: 'banner', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: null },
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    svc.dismiss();
    svc.resetSessionGuards();
  });

  it('confirms "Equipar ahora" ONLY when server equip_cosmetics succeeds, marks seen, and closes', async () => {
    const fixture = TestBed.createComponent(UnlockCelebrationComponent);
    svc.celebrate({
      id: 'ascenso_forja_1',
      kind: 'promotion',
      type: 'rank',
      name: 'Sargento I',
      emoji: '▲▲',
      rankId: 'sargento',
      rankLabel: 'Sargento I',
      divLabel: 'I',
      xpTotal: 9750,
      primaryReward: {
        id: 'banner_forja',
        slot: 'banner',
        name: 'Forja',
        rarity: 'legendary',
        sourceType: 'rank',
        requirementLabel: 'Sargento I (9.750 XP)',
      },
      unseenIds: ['banner_forja'],
    });
    fixture.detectChanges();

    const equipBtn = fixture.nativeElement.querySelector('.uc-btn-primary') as HTMLButtonElement;
    expect(equipBtn.textContent).toContain('Equipar ahora');

    equipBtn.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 15));
    fixture.detectChanges();

    expect(mockSb.rpc).toHaveBeenCalledWith('equip_cosmetics', expect.objectContaining({ p_banner: 'banner_forja' }));
    expect(mockSb.rpc).toHaveBeenCalledWith('mark_unlocks_seen', {
      p_cosmetic_ids: ['banner_forja'],
      p_mark_migration_summary: false,
    });
    expect(mockToast.success).toHaveBeenCalledWith('Recompensa equipada', expect.stringContaining('Forja'));
    expect(svc.activeUnlock()).toBeNull();
  });

  it('does NOT confirm or close when "Equipar ahora" fails on server or offline', async () => {
    const fixture = TestBed.createComponent(UnlockCelebrationComponent);
    svc.celebrate({
      id: 'ascenso_forja_err',
      kind: 'promotion',
      type: 'rank',
      name: 'Sargento I',
      emoji: '▲▲',
      rankId: 'sargento',
      rankLabel: 'Sargento I',
      divLabel: 'I',
      xpTotal: 9750,
      primaryReward: {
        id: 'banner_forja',
        slot: 'banner',
        name: 'Forja',
        rarity: 'legendary',
        sourceType: 'rank',
        requirementLabel: 'Sargento I (9.750 XP)',
      },
      unseenIds: ['banner_forja'],
    });
    fixture.detectChanges();

    // Caso 1: error del servidor
    mockSb.rpc.mockResolvedValueOnce({ data: null, error: { code: '500', message: 'Server unavailable' } });
    const equipBtn = fixture.nativeElement.querySelector('.uc-btn-primary') as HTMLButtonElement;
    equipBtn.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 15));
    fixture.detectChanges();

    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalled();
    expect(mockSyncQueue.enqueue).not.toHaveBeenCalled();
    expect(svc.activeUnlock()).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Server unavailable');

    // Caso 2: sin conexión -> exige confirmación del servidor, no encola ni confirma
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    equipBtn.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 15));
    fixture.detectChanges();

    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockSyncQueue.enqueue).not.toHaveBeenCalled();
    expect(svc.activeUnlock()).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Sin conexión');
    onLineSpy.mockRestore();
  });

  it('closes via Escape key and calls mark_unlocks_seen', async () => {
    const fixture = TestBed.createComponent(UnlockCelebrationComponent);
    svc.celebrate({
      id: 'ascenso_esc',
      kind: 'promotion',
      type: 'rank',
      name: 'Cabo II',
      emoji: '▲',
      rankId: 'cabo',
      rankLabel: 'Cabo II',
      divLabel: 'II',
      unseenIds: ['frame_remaches'],
    });
    fixture.detectChanges();

    expect(svc.activeUnlock()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await Promise.resolve();
    fixture.detectChanges();

    expect(svc.activeUnlock()).toBeNull();
    expect(mockSb.rpc).toHaveBeenCalledWith('mark_unlocks_seen', {
      p_cosmetic_ids: ['frame_remaches'],
      p_mark_migration_summary: false,
    });
  });

  it('disables rotating rays under prefers-reduced-motion: reduce and allows manual toggle otherwise', () => {
    // 1. Con movimiento normal: rayos activos y toggleable
    const fixture1 = TestBed.createComponent(UnlockCelebrationComponent);
    svc.celebrate({
      id: 'ascenso_rays_1',
      kind: 'promotion',
      type: 'rank',
      name: 'Soldado I',
      emoji: '★★',
      rankId: 'soldado',
      rankLabel: 'Soldado I',
    });
    fixture1.detectChanges();
    expect(fixture1.nativeElement.querySelector('.uc-rays')).not.toBeNull();

    const toggleBtn = fixture1.nativeElement.querySelector('.uc-rays-toggle') as HTMLButtonElement;
    toggleBtn.click();
    fixture1.detectChanges();
    expect(fixture1.nativeElement.querySelector('.uc-rays')).toBeNull();
    svc.dismiss();

    // 2. Con prefers-reduced-motion: reduce -> sin rayos y con etiqueta informativa
    mockMatchMedia(true);
    svc.setRaysEnabled(true);
    const fixture2 = TestBed.createComponent(UnlockCelebrationComponent);
    svc.celebrate({
      id: 'ascenso_rays_reduced',
      kind: 'promotion',
      type: 'rank',
      name: 'Soldado I',
      emoji: '★★',
      rankId: 'soldado',
      rankLabel: 'Soldado I',
    });
    fixture2.detectChanges();

    expect(fixture2.nativeElement.querySelector('.uc-rays')).toBeNull();
    expect(fixture2.nativeElement.textContent).toContain('Movimiento reducido');
  });

  it('renders single migration summary modal and marks migration_summary seen on Continuar', async () => {
    const fixture = TestBed.createComponent(UnlockCelebrationComponent);
    svc.celebrate({
      id: 'migration_summary_sargento_3',
      kind: 'migration_summary',
      type: 'migration',
      name: 'Sargento II',
      emoji: '▲▲',
      rankId: 'sargento',
      rankLabel: 'Sargento II',
      divLabel: 'II',
      xpTotal: 8500,
      migrationRewards: [
        { id: 'color_verde_oliva', slot: 'color', name: 'Verde oliva', rarity: 'common', sourceType: 'rank', requirementLabel: 'Soldado IV' },
        { id: 'frame_hachas', slot: 'frame', name: 'Hachas', rarity: 'rare', sourceType: 'rank', requirementLabel: 'Sargento II' },
        { id: 'banner_trinchera', slot: 'banner', name: 'Trinchera', rarity: 'common', sourceType: 'rank', requirementLabel: 'Soldado I' },
      ],
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('3 recompensas desbloqueadas');
    expect(text).toContain('Legado intacto');
    expect(text).toContain('Hachas');

    const continueBtn = fixture.nativeElement.querySelector('.uc-btn-ghost') as HTMLButtonElement;
    continueBtn.click();
    await Promise.resolve();
    fixture.detectChanges();

    expect(svc.activeUnlock()).toBeNull();
    expect(mockSb.rpc).toHaveBeenCalledWith('mark_unlocks_seen', {
      p_cosmetic_ids: null,
      p_mark_migration_summary: true,
    });
  });
});

