import * as ngCore from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RewardsPageComponent } from './rewards-page.component';
import { AuthService } from '../../../core/auth/auth.service';
import { RankService } from '../../../core/services/rank.service';
import { ProgressionService } from '../../../core/services/progression.service';
import { ProfileService } from '../profile/profile.service';
import { ToastService } from '../../../shared/services/toast/toast.service';
import { SupabaseService } from '../../../core/supabase.service';
import { OfflineStorageService } from '../../../core/services/offline-storage.service';
import { SyncQueueService } from '../../../core/services/sync-queue.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

describe('RewardsPageComponent (/client/rewards)', () => {
  let mockSb: any;
  let mockToast: { success: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const resolveResources = (ngCore as Record<string, any>)['\u0275resolveComponentResources'];
    if (typeof resolveResources === 'function') {
      await resolveResources(() => Promise.resolve(''));
    }

    mockToast = { success: vi.fn(), info: vi.fn(), error: vi.fn() };

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
      removeChannel: vi.fn(),
      single: vi.fn(() => Promise.resolve({ data: { id: 'c-1', full_name: 'Carlos Atleta' }, error: null })),
      maybeSingle: vi.fn(() =>
        Promise.resolve({
          data: {
            role: 'client',
            equipped_frame: 'silver',
            unlocked_frames: ['silver'],
            banner_color: 'c2',
            banner_pattern: 'p1',
            unlocked_banners: ['c2', 'p1'],
            xp_total: 8500,
            rank_level: 3,
            days_xp: 120,
            sets_xp: 480,
            progress_xp: 7900,
          },
          error: null,
        })
      ),
      rpc: vi.fn((fn: string) => {
        if (fn === 'get_progression_snapshot') {
          return Promise.resolve({
            data: {
              rank: { xpTotal: 8500, rankLevel: 3, rankDivision: 2, rankId: 'sargento', daysXp: 120, setsXp: 480, progressXp: 7900 },
              equipped: { color: 'color_bronce', texture: null, frame: 'frame_hachas', banner: null, title: null },
              unlocks: [
                { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'color_bronce', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-02', seenAt: '2026-01-02' },
                { cosmeticId: 'frame_hachas', slot: 'frame', unlockSource: 'rank', unlockedAt: '2026-01-03', seenAt: '2026-01-03' },
                { cosmeticId: 'banner_trinchera', slot: 'banner', unlockSource: 'rank', unlockedAt: '2026-01-04', seenAt: '2026-01-04' },
                { cosmeticId: 'silver', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2025-12-01', seenAt: '2025-12-01' },
              ],
              unseenUnlocks: [],
              migrationSummaryPending: false,
              migrationUnlocks: [],
            },
            error: null,
          });
        }
        if (fn === 'equip_cosmetics') {
          return Promise.resolve({
            data: { color: 'color_bronce', texture: null, frame: 'frame_hachas', banner: 'banner_trinchera', title: null },
            error: null,
          });
        }
        return Promise.resolve({ data: null, error: null });
      }),
    };
    mockSb.client = mockSb;

    await TestBed.configureTestingModule({
      imports: [RewardsPageComponent],
      providers: [
        provideRouter([]),
        RankService,
        ProgressionService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal({ id: 'c-1' }), profile: signal({ id: 'c-1', fullName: 'Carlos Atleta', role: 'client' }), loadProfile: vi.fn(() => Promise.resolve()) } },
        { provide: ProfileService, useValue: { profile: signal({ id: 'c-1', full_name: 'Carlos Atleta' }), load: vi.fn(() => Promise.resolve({ id: 'c-1', full_name: 'Carlos Atleta' })) } },
        { provide: OfflineStorageService, useValue: { getItem: vi.fn(() => Promise.resolve(undefined)), updateItem: vi.fn(() => Promise.resolve()) } },
        { provide: SyncQueueService, useValue: { enqueue: vi.fn(() => Promise.resolve()) } },
        { provide: ToastService, useValue: mockToast },
      ],
    })
      .overrideComponent(RewardsPageComponent, {
        remove: { imports: [FcIconComponent], styleUrl: './rewards-page.component.scss' },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();
  });

  it('renders unlocked/locked rewards with requirements, Legado filter, collections, and equips via equip_cosmetics', async () => {
    const fixture = TestBed.createComponent(RewardsPageComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Recompensas');
    expect(el.textContent).toContain('Forja');
    expect(el.textContent).toContain('Sargento I (9.750 XP)');
    expect(el.textContent).toContain('Plata');
    expect(el.textContent).toContain('Legado');

    // Filtrar a desbloqueadas y equipar banner Trinchera
    fixture.componentInstance.statusFilter.set('unlocked');
    fixture.detectChanges();

    const trincheraCard = Array.from(el.querySelectorAll('.reward-card')).find((c) =>
      c.textContent?.includes('Trinchera')
    )!;
    const equipBtn = trincheraCard.querySelector('button.equip-btn') as HTMLButtonElement;
    equipBtn.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));

    expect(mockSb.rpc).toHaveBeenCalledWith('equip_cosmetics', {
      p_color: 'color_bronce',
      p_texture: '',
      p_frame: 'frame_hachas',
      p_banner: 'banner_trinchera',
      p_title: '',
    });
    expect(mockToast.success).toHaveBeenCalled();
  });

  it('shows honest pre-sprint17a notice with ZERO invented unlocks and ZERO invented progress bars', async () => {
    mockSb.rpc.mockImplementation((fn: string) =>
      Promise.resolve({
        data: null,
        error: { code: 'PGRST202', message: `Could not find function ${fn}` },
      })
    );

    const fixture = TestBed.createComponent(RewardsPageComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.legacy-notice')?.textContent).toContain('sprint17a');
    expect(el.querySelectorAll('.reward-progress').length).toBe(0);

    // Filtrar a desbloqueadas: solo Gris acero + ítems reales de BD (silver, c2, p1)
    fixture.componentInstance.statusFilter.set('unlocked');
    fixture.detectChanges();
    const unlockedNames = Array.from(el.querySelectorAll('.reward-name')).map((n) => n.textContent?.trim());
    expect(unlockedNames).toContain('Gris acero');
    expect(unlockedNames).toContain('Plata');
    expect(unlockedNames).not.toContain('Verde oliva');
    expect(unlockedNames).not.toContain('Carbono');
  });
});
