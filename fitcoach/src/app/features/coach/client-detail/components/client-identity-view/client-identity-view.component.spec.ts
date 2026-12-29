import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ClientIdentityViewComponent } from './client-identity-view.component';
import { RankService } from '../../../../../core/services/rank.service';
import { ToastService } from '../../../../../shared/services/toast/toast.service';
import { SupabaseService } from '../../../../../core/supabase.service';
import { AuthService } from '../../../../../core/auth/auth.service';
import { OfflineStorageService } from '../../../../../core/services/offline-storage.service';
import { signal } from '@angular/core';

describe('ClientIdentityViewComponent (Vista del Coach — paridad visual con el atleta)', () => {
  beforeEach(async () => {
    const mockSb: any = {
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
      rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    mockSb.client = mockSb;

    await TestBed.configureTestingModule({
      imports: [ClientIdentityViewComponent],
      providers: [
        RankService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal({ id: 'coach-1' }), profile: signal({ id: 'coach-1', role: 'coach' }) } },
        { provide: OfflineStorageService, useValue: { getItem: vi.fn(() => Promise.resolve(undefined)), updateItem: vi.fn(() => Promise.resolve()) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('renders the exact same ProfileBanner cosmetics (banner, color, texture, frame, title) as the athlete', () => {
    const fixture = TestBed.createComponent(ClientIdentityViewComponent);
    const comp = fixture.componentInstance;
    comp.clientId = 'athlete-1';
    comp.clientName = 'Carlos Atleta';
    comp.athleteRank.set({ xpTotal: 45000, rankLevel: 7, daysXp: 400, setsXp: 1500, progressXp: 43100 });

    comp.applyProfileCosmetics({
      equipped_color: 'color_oro_real',
      equipped_texture: 'texture_filigrana',
      equipped_banner: 'banner_forja',
      equipped_frame: 'frame_holografico',
      equipped_title: 'title_leyenda',
      banner_color: 'c2',
      banner_pattern: 'p1',
      unlocked_frames: ['silver', 'frame_holografico'],
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(comp.bannerPreset()).toBe('banner_forja');
    expect(comp.equippedFrame()).toBe('frame_holografico');
    expect(comp.equippedTitle()).toBe('title_leyenda');
    expect(el.querySelector('app-profile-banner')).not.toBeNull();
    expect(el.querySelector('.fc-ban-forja')).not.toBeNull();
    expect(el.querySelector('.fc-frame-holografico')).not.toBeNull();
    expect(el.textContent).toContain('Leyenda');
    expect(el.textContent).not.toContain('Zafiro');
    expect(el.textContent).not.toMatch(/Nivel\s+\d+/i);
  });

  it('falls back cleanly to legacy banner_color, banner_pattern, and equipped_frame when sprint17a columns are absent', () => {
    const fixture = TestBed.createComponent(ClientIdentityViewComponent);
    const comp = fixture.componentInstance;
    comp.clientId = 'athlete-2';
    comp.clientName = 'Ana Legacy';
    comp.athleteRank.set({ xpTotal: 2000, rankLevel: 1, daysXp: 80, setsXp: 200, progressXp: 1720 });

    comp.applyProfileCosmetics({
      equipped_frame: 'silver',
      banner_color: 'c2',
      banner_pattern: 'p1',
      unlocked_frames: ['silver'],
    });
    fixture.detectChanges();

    expect(comp.bannerPreset()).toBeNull();
    expect(comp.bannerColor()).toBe('c2');
    expect(comp.bannerTexture()).toBe('p1');
    expect(comp.equippedFrame()).toBe('silver');
    expect(fixture.nativeElement.querySelector('.frame-silver')).not.toBeNull();
  });
});

