import * as ngCore from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProfileEditComponent } from './profile-edit.component';
import { ProfileService } from './profile.service';
import { RankService } from '../../../core/services/rank.service';
import { ProgressionService } from '../../../core/services/progression.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { SupabaseService } from '../../../core/supabase.service';
import { OfflineStorageService } from '../../../core/services/offline-storage.service';
import { SyncQueueService } from '../../../core/services/sync-queue.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

describe('ProfileEditComponent (Pantalla 2 — Perfil)', () => {
  let mockSb: any;

  beforeEach(async () => {
    const resolveResources = (ngCore as Record<string, any>)['\u0275resolveComponentResources'];
    if (typeof resolveResources === 'function') {
      await resolveResources(() => Promise.resolve(''));
    }

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      single: vi.fn(() =>
        Promise.resolve({
          data: {
            id: 'c-1',
            full_name: 'Carlos Atleta',
            goal: 'muscle_gain',
            equipped_frame: 'frame_hachas',
            banner_color: 'color_bronce',
            banner_pattern: 'texture_cuero',
            unlocked_frames: ['silver'],
            unlocked_banners: ['c2'],
          },
          error: null,
        })
      ),
      maybeSingle: vi.fn(() =>
        Promise.resolve({
          data: { xp_total: 8500, rank_level: 3, days_xp: 180, sets_xp: 520, progress_xp: 7800 },
          error: null,
        })
      ),
      channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
      removeChannel: vi.fn(),
      rpc: vi.fn((fn: string) => {
        if (fn === 'get_progression_snapshot') {
          return Promise.resolve({
            data: {
              rank: { xpTotal: 8500, rankLevel: 3, rankDivision: 2, rankId: 'sargento', daysXp: 180, setsXp: 520, progressXp: 7800 },
              equipped: { color: 'color_bronce', texture: 'texture_cuero', frame: 'frame_hachas', banner: 'banner_trinchera', title: null },
              unlocks: [
                { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'frame_hachas', slot: 'frame', unlockSource: 'rank', unlockedAt: '2026-01-02', seenAt: '2026-01-02' },
              ],
              unseenUnlocks: [],
              migrationSummaryPending: false,
              migrationUnlocks: [],
            },
            error: null,
          });
        }
        return Promise.resolve({ data: null, error: null });
      }),
    };
    mockSb.client = mockSb;

    await TestBed.configureTestingModule({
      imports: [ProfileEditComponent],
      providers: [
        provideRouter([]),
        RankService,
        ProgressionService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal({ id: 'c-1' }), profile: signal({ id: 'c-1', fullName: 'Carlos Atleta', role: 'client' }), logout: vi.fn(), loadProfile: vi.fn(() => Promise.resolve()) } },
        {
          provide: ThemeService,
          useValue: {
            preference: signal('dark'),
            uiTheme: signal('actual'),
            dragonEmbers: signal(true),
            setPreference: vi.fn(),
            setUiTheme: vi.fn(),
            toggleDragonEmbers: vi.fn(),
          },
        },
        { provide: OfflineStorageService, useValue: { getItem: vi.fn(() => Promise.resolve(undefined)), updateItem: vi.fn(() => Promise.resolve()) } },
        { provide: SyncQueueService, useValue: { enqueue: vi.fn(() => Promise.resolve()) } },
      ],
    })
      .overrideComponent(ProfileEditComponent, {
        remove: { imports: [FcIconComponent], styleUrl: './profile-edit.component.scss' },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .overrideComponent(ProfileEditComponent, {
        set: {
          providers: [
            {
              provide: ProfileService,
              useValue: {
                profile: signal({
                  id: 'c-1',
                  full_name: 'Carlos Atleta',
                  goal: 'muscle_gain',
                  equipped_frame: 'frame_hachas',
                  banner_color: 'color_bronce',
                  banner_pattern: 'texture_cuero',
                }),
                load: vi.fn(() => Promise.resolve(null)),
                goalLabel: () => 'Ganar músculo',
                goalEmoji: () => '💪',
              },
            },
          ],
        },
      })
      .compileComponents();
  });

  it('renders banner without "Nivel X", hexagonal emblem progress, honest league/challenge cards, and progression links', async () => {
    const fixture = TestBed.createComponent(ProfileEditComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Carlos Atleta');
    expect(text).toContain('Sargento II');
    expect(text).not.toMatch(/Nivel\s+\d+/i);
    expect(el.querySelector('fc-hex-emblem')).not.toBeNull();
    expect(text).toContain('Liga de temporada');
    expect(text).toContain('Reto semanal');
    expect(text).toContain('Próximamente');
    expect(text).toContain('Recompensas');
    expect(text).toContain('Editor de perfil');
    expect(text).toContain('Estilo de interfaz');
    expect(text).toContain('Actual');
    expect(text).toContain('Retro');
    expect(text).toContain('Claro');
    expect(text).toContain('Oscuro');
  });
});

