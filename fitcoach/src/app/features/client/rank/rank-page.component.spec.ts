import * as ngCore from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Router } from '@angular/router';
import { RankPageComponent } from './rank-page.component';
import { RankService } from '../../../core/services/rank.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProgressStore } from '../../../state/progress.store';
import { SupabaseService } from '../../../core/supabase.service';
import { OfflineStorageService } from '../../../core/services/offline-storage.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

describe('RankPageComponent (Pantalla 1 — Carrera)', () => {
  let rankSvc: RankService;

  beforeEach(async () => {
    const resolveResources = (ngCore as Record<string, any>)['\u0275resolveComponentResources'];
    if (typeof resolveResources === 'function') {
      await resolveResources(() => Promise.resolve(''));
    }

    const mockSb: any = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      maybeSingle: vi.fn(() =>
        Promise.resolve({
          data: {
            xp_total: 2200, // Soldado II
            rank_level: 1,
            days_xp: 120,
            sets_xp: 480,
            progress_xp: 1600,
          },
          error: null,
        })
      ),
      rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    mockSb.client = mockSb;

    const mockAuth = {
      user: signal({ id: 'client-1' }),
      profile: signal({ id: 'client-1', full_name: 'Atleta Test' }),
      isCoach: signal(false),
    };

    const mockProgressStore = {
      loading: signal(false),
      weightImprovedDisplay: signal(14),
      loadWeightImproved: vi.fn(() => Promise.resolve()),
    };

    const mockOffline = {
      getItem: vi.fn(() => Promise.resolve(undefined)),
      updateItem: vi.fn(() => Promise.resolve()),
    };

    await TestBed.configureTestingModule({
      imports: [RankPageComponent],
      providers: [
        RankService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: mockAuth },
        { provide: ProgressStore, useValue: mockProgressStore },
        { provide: OfflineStorageService, useValue: mockOffline },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    })
      .overrideComponent(RankPageComponent, {
        remove: { imports: [FcIconComponent], styleUrls: ['./rank-page.component.scss'] },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();

    rankSvc = TestBed.inject(RankService);
  });

  it('renders Carrera hero and the 8-rank grid with approved catalog reward names', async () => {
    const fixture = TestBed.createComponent(RankPageComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Carrera');
    expect(el.querySelector('.rank-hero h2')?.textContent?.trim()).toBe('Soldado II');

    const tiles = el.querySelectorAll('.career-grid .rank-tile');
    expect(tiles).toHaveLength(8);

    const tileNames = Array.from(tiles).map((t) => t.querySelector('.tile-name')?.textContent?.trim());
    expect(tileNames).toEqual([
      'Recluta',
      'Soldado',
      'Cabo',
      'Sargento',
      'Teniente',
      'Capitán',
      'Comandante',
      'Leyenda',
    ]);

    const fullText = el.textContent ?? '';
    expect(fullText).toContain('Gris acero');
    expect(fullText).toContain('Camuflaje táctico');
    expect(fullText).toContain('Forja');
    expect(fullText).toContain('Dragón');
    expect(fullText).toContain('Aurora');
    expect(fullText).toContain('Marco holográfico');
    expect(fullText).toContain('Sin divisiones');
  });

  it('shows offline indicator badge when viewing cached progression without connection', async () => {
    const fixture = TestBed.createComponent(RankPageComponent);
    await fixture.componentInstance.ngOnInit();
    rankSvc.isOfflineSnapshot.set(true);
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.offline-pill');
    expect(pill?.textContent?.trim()).toBe('Offline');
  });
});
