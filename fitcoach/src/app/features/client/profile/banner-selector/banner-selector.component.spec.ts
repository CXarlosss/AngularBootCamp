import * as ngCore from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BannerSelectorComponent } from './banner-selector.component';
import { AuthService } from '../../../../core/auth/auth.service';
import { RankService } from '../../../../core/services/rank.service';
import { ProgressionService } from '../../../../core/services/progression.service';
import { ProfileService } from '../profile.service';
import { ToastService } from '../../../../shared/services/toast/toast.service';
import { SupabaseService } from '../../../../core/supabase.service';
import { OfflineStorageService } from '../../../../core/services/offline-storage.service';
import { SyncQueueService } from '../../../../core/services/sync-queue.service';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { COSMETIC_CATALOG } from '../../../../core/progression/progression.catalog';
import { formatLegacyCosmeticName, resolveTextureClass } from '../../../../core/progression/cosmetic-visuals';
import { BANNER_COLORS, BANNER_PATTERNS } from '../profile-banner/banner.types';
import { FRAME_CATALOG } from '../frame-catalog';
import { FRAME_DEFS } from '../../../../shared/components/avatar-frame/avatar-frame.types';

describe('BannerSelectorComponent (/client/profile/banner — Editor)', () => {
  let progression: ProgressionService;
  let mockSb: any;
  let mockToast: { success: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let mockSyncQueue: { enqueue: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const resolveResources = (ngCore as Record<string, any>)['\u0275resolveComponentResources'];
    if (typeof resolveResources === 'function') {
      await resolveResources(() => Promise.resolve(''));
    }

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      eq: vi.fn(() => mockSb),
      single: vi.fn(() => Promise.resolve({ data: { id: 'c-1', full_name: 'Carlos Atleta' }, error: null })),
      maybeSingle: vi.fn(() =>
        Promise.resolve({
          data: { xp_total: 2200, rank_level: 1, days_xp: 120, sets_xp: 480, progress_xp: 1600 },
          error: null,
        })
      ),
      rpc: vi.fn((fn: string) => {
        if (fn === 'get_progression_snapshot') {
          return Promise.resolve({
            data: {
              rank: { xpTotal: 2200, rankLevel: 1, rankDivision: 2, rankId: 'soldado', daysXp: 120, setsXp: 480, progressXp: 1600 },
              equipped: { color: 'color_gris_acero', texture: null, frame: 'none', banner: null, title: null },
              unlocks: [
                { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'color_verde_oliva', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'texture_malla', slot: 'texture', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'frame_chapa', slot: 'frame', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'silver', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
                { cosmeticId: 'c2', slot: 'legacy_banner', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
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
            data: { color: 'color_verde_oliva', texture: null, frame: 'none', banner: null, title: null },
            error: null,
          });
        }
        return Promise.resolve({ data: null, error: null });
      }),
    };
    mockSb.client = mockSb;

    const mockAuth = {
      user: signal({ id: 'c-1' }),
      profile: signal({ id: 'c-1', fullName: 'Carlos Atleta', role: 'client' }),
      loadProfile: vi.fn(() => Promise.resolve()),
    };

    const mockProfileSvc = {
      profile: signal({ id: 'c-1', full_name: 'Carlos Atleta' }),
      load: vi.fn(() => Promise.resolve({ id: 'c-1', full_name: 'Carlos Atleta' })),
    };

    const mockOffline = {
      getItem: vi.fn(() => Promise.resolve(undefined)),
      updateItem: vi.fn(() => Promise.resolve()),
    };

    mockToast = { success: vi.fn(), info: vi.fn(), error: vi.fn() };
    mockSyncQueue = { enqueue: vi.fn(() => Promise.resolve()) };

    await TestBed.configureTestingModule({
      imports: [BannerSelectorComponent],
      providers: [
        RankService,
        ProgressionService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: mockAuth },
        { provide: ProfileService, useValue: mockProfileSvc },
        { provide: OfflineStorageService, useValue: mockOffline },
        { provide: SyncQueueService, useValue: mockSyncQueue },
        { provide: ToastService, useValue: mockToast },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    })
      .overrideComponent(BannerSelectorComponent, {
        remove: { imports: [FcIconComponent], styleUrl: './banner-selector.component.scss' },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();

    progression = TestBed.inject(ProgressionService);
  });

  it('renders sticky preview without "Nivel X", 4 tabs, Legado badge, locked requirements, and single "Guardar y equipar" button', async () => {
    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;

    // 1. Vista previa fija sin «Nivel X»
    const preview = el.querySelector('.sticky-preview')!;
    expect(preview).not.toBeNull();
    expect(preview.textContent).toContain('Soldado II');
    expect(preview.textContent).not.toMatch(/Nivel\s+\d+/i);

    // 2. 4 pestañas exactas
    const tabLabels = Array.from(el.querySelectorAll('.editor-tabs [role="tab"] span:first-child')).map((n) =>
      n.textContent?.trim()
    );
    expect(tabLabels).toEqual(['Color', 'Textura', 'Marco', 'Banner']);

    // 3. Legado visible en Color (c2 = Esmeralda) + bloqueado con requisito (Cromo = Cabo IV)
    expect(el.textContent).toContain('Legado');
    expect(el.textContent).toContain('Esmeralda');
    expect(el.textContent).toContain('Cabo IV (3.000 XP)');

    // 4. Botón único «Guardar y equipar» inicialmente deshabilitado
    const saveBtns = el.querySelectorAll('button.save-equip-btn');
    expect(saveBtns).toHaveLength(1);
    expect(saveBtns[0].textContent?.trim()).toBe('Guardar y equipar');
    expect((saveBtns[0] as HTMLButtonElement).disabled).toBe(true);

    // 5. Seleccionar color bloqueado (Cromo) muestra aviso y mantiene deshabilitado el botón
    const cromoCard = Array.from(el.querySelectorAll('button.cosmetic-card')).find((b) =>
      b.textContent?.includes('Cromo')
    ) as HTMLButtonElement;
    cromoCard.click();
    fixture.detectChanges();
    expect(el.querySelector('.preview-chip.is-locked')?.textContent).toContain('Cabo IV (3.000 XP)');
    expect((saveBtns[0] as HTMLButtonElement).disabled).toBe(true);

    // 6. Seleccionar color desbloqueado (Verde oliva) habilita «Guardar y equipar» e invoca equip_cosmetics
    const olivaCard = Array.from(el.querySelectorAll('button.cosmetic-card')).find((b) =>
      b.textContent?.includes('Verde oliva')
    ) as HTMLButtonElement;
    olivaCard.click();
    fixture.detectChanges();
    expect((saveBtns[0] as HTMLButtonElement).disabled).toBe(false);

    (saveBtns[0] as HTMLButtonElement).click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));

    expect(mockSb.rpc).toHaveBeenCalledWith('equip_cosmetics', {
      p_color: 'color_verde_oliva',
      p_texture: '',
      p_frame: 'none',
      p_banner: '',
      p_title: '',
    });
  });

  it('shows Legado badge on old frames in Marco tab and official banners in Banner tab', async () => {
    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();

    fixture.componentInstance.activeTab.set('frame');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Plata');
    expect(fixture.nativeElement.textContent).toContain('Legado');
    expect(fixture.nativeElement.textContent).toContain('Marco holográfico');

    fixture.componentInstance.activeTab.set('banner');
    fixture.detectChanges();
    const bannerText = fixture.nativeElement.textContent ?? '';
    expect(bannerText).toContain('Aurora');
    expect(bannerText).toContain('Forja');
    expect(bannerText).toContain('Carbono');
    expect(bannerText).toContain('Holograma');
    expect(bannerText).toContain('Neón');
    expect(bannerText).toContain('Camuflaje');
    expect(bannerText).toContain('Escamas de dragón');
    expect(progression.getItemsForTab('banner').length).toBeGreaterThanOrEqual(20);
  });

  it('does NOT show a false save toast or enqueue errors when clicking "Guardar y equipar" without sprint17a applied', async () => {
    mockSb.rpc.mockImplementation((fn: string) => {
      if (fn === 'get_progression_snapshot' || fn === 'equip_cosmetics') {
        return Promise.resolve({
          data: null,
          error: { code: '42883', message: `function public.${fn} does not exist` },
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    mockSb.maybeSingle.mockImplementation(() =>
      Promise.resolve({
        data: {
          role: 'client',
          equipped_frame: 'silver',
          unlocked_frames: ['silver'],
          banner_color: 'c2',
          banner_pattern: 'p0',
          unlocked_banners: ['c2', 'p0'],
          xp_total: 2200,
          rank_level: 1,
          days_xp: 120,
          sets_xp: 480,
          progress_xp: 1600,
        },
        error: null,
      })
    );

    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(progression.usingLegacyFallback()).toBe(true);
    const equippedBefore = { ...progression.equipped() };

    // Sin sprint17a, Verde oliva NO se inventa como desbloqueado; elegimos Gris acero (siempre disponible)
    expect(progression.isUnlocked('color_verde_oliva')).toBe(false);
    const grisCard = Array.from(fixture.nativeElement.querySelectorAll('button.cosmetic-card')).find((b: any) =>
      b.textContent?.includes('Gris acero')
    ) as HTMLButtonElement;
    grisCard.click();
    fixture.detectChanges();

    const saveBtn = fixture.nativeElement.querySelector('button.save-equip-btn') as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);
    saveBtn.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));

    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalledWith(
      'No se pudo guardar',
      expect.stringMatching(/sprint17a/i)
    );
    expect(mockSyncQueue.enqueue).not.toHaveBeenCalled();
    expect(progression.equipped()).toEqual(equippedBefore);
  });

  it('opens directly on the Marco tab when navigated from /client/profile/frames (?tab=frame) preserving Legado frames', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [BannerSelectorComponent],
      providers: [
        RankService,
        ProgressionService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal({ id: 'c-1' }), profile: signal({ id: 'c-1', fullName: 'Carlos Atleta', role: 'client' }), loadProfile: vi.fn(() => Promise.resolve()) } },
        { provide: ProfileService, useValue: { profile: signal({ id: 'c-1', full_name: 'Carlos Atleta' }), load: vi.fn(() => Promise.resolve({ id: 'c-1', full_name: 'Carlos Atleta' })) } },
        { provide: OfflineStorageService, useValue: { getItem: vi.fn(() => Promise.resolve(undefined)), updateItem: vi.fn(() => Promise.resolve()) } },
        { provide: SyncQueueService, useValue: mockSyncQueue },
        { provide: ToastService, useValue: mockToast },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ tab: 'frame' }) } } },
      ],
    })
      .overrideComponent(BannerSelectorComponent, {
        remove: { imports: [FcIconComponent], styleUrl: './banner-selector.component.scss' },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();

    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fixture.componentInstance.activeTab()).toBe('frame');
    expect(fixture.nativeElement.textContent).toContain('Plata');
    expect(fixture.nativeElement.textContent).toContain('Legado');
  });

  it('separates items into "Tus rangos" and "Legado", omits "Disponible", distinguishes "Equipado" from "Vista previa", and keeps official tab counts', async () => {
    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;

    // 1. Secciones separadas «Tus rangos» y «Legado»
    const sectionTitles = Array.from(el.querySelectorAll('.section-group-title')).map((n) =>
      n.textContent?.trim()
    );
    expect(sectionTitles).toEqual(['Tus rangos', 'Legado']);

    // 2. El contador de la pestaña Color solo cuenta ítems oficiales (2/7), sin mezclar legado (c2)
    expect(fixture.componentInstance.tabCountLabel('color')).toBe('2/7');
    expect(el.querySelector('.legacy-count')?.textContent?.trim()).toBe('1');

    // 3. Nunca aparece «Disponible»
    expect(el.textContent).not.toContain('Disponible');

    // 4. Gris acero está «Equipado»; al pulsar Verde oliva, Verde oliva muestra «Vista previa» y Gris acero sigue «Equipado»
    const cards = () => Array.from(el.querySelectorAll('button.cosmetic-card')) as HTMLButtonElement[];
    const gris = cards().find((b) => b.textContent?.includes('Gris acero'))!;
    const oliva = cards().find((b) => b.textContent?.includes('Verde oliva'))!;

    expect(gris.textContent).toContain('Equipado');
    expect(oliva.textContent).not.toContain('Equipado');
    expect(oliva.textContent).not.toContain('Vista previa');

    oliva.click();
    fixture.detectChanges();

    expect(gris.textContent).toContain('Equipado');
    expect(oliva.textContent).toContain('Vista previa');
    expect(oliva.classList.contains('is-preview')).toBe(true);
    expect(gris.classList.contains('is-equipped')).toBe(true);
  });

  it('never displays raw internal IDs (including legacy frame "rank") while preserving internal IDs, and renders enlarged frame thumbs', async () => {
    mockSb.rpc.mockImplementation((fn: string) => {
      if (fn === 'get_progression_snapshot') {
        return Promise.resolve({
          data: {
            rank: { xpTotal: 2200, rankLevel: 1, rankDivision: 2, rankId: 'soldado', daysXp: 120, setsXp: 480, progressXp: 1600 },
            equipped: { color: 'color_gris_acero', texture: null, frame: 'rank', banner: null, title: null },
            unlocks: [
              { cosmeticId: 'color_gris_acero', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'frame_chapa', slot: 'frame', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'rank', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'rank_3', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'unknown_raw_frame_id', slot: 'legacy_frame', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
            ],
            unseenUnlocks: [],
            migrationSummaryPending: false,
            migrationUnlocks: [],
          },
          error: null,
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.componentInstance.activeTab.set('frame');
    fixture.detectChanges();

    const frameItems = progression.getItemsForTab('frame');
    const rankFrame = frameItems.find((i) => i.id === 'rank');
    expect(rankFrame).toBeDefined();
    expect(rankFrame!.id).toBe('rank');
    expect(rankFrame!.name).toBe('Marco de rango');
    expect(rankFrame!.isLegacy).toBe(true);

    // Ninguna tarjeta renderizada muestra su ID interno crudo
    const renderedNames = Array.from(fixture.nativeElement.querySelectorAll('.card-name')).map(
      (n: any) => n.textContent?.trim()
    );
    expect(renderedNames).toContain('Marco de rango');
    expect(renderedNames).not.toContain('rank');
    expect(renderedNames).not.toContain('rank_3');
    expect(renderedNames).not.toContain('unknown_raw_frame_id');

    // Miniaturas de marcos agrandadas con clase frame-lg
    const frameThumbs = fixture.nativeElement.querySelectorAll('.card-thumb.is-frame-thumb .avatar-frame-wrapper.frame-lg');
    expect(frameThumbs.length).toBeGreaterThanOrEqual(frameItems.length);

    // Guardia exhaustiva sobre TODOS los catálogos oficiales, legado y desconocidos
    const allKnownIds: Array<{ id: string; slot: 'color' | 'texture' | 'frame' | 'banner'; name: string }> = [
      ...COSMETIC_CATALOG.filter((c) => c.slot !== 'title').map((c) => ({
        id: c.id,
        slot: c.slot as 'color' | 'texture' | 'frame' | 'banner',
        name: c.name,
      })),
      ...BANNER_COLORS.map((c) => ({ id: c.id, slot: 'color' as const, name: formatLegacyCosmeticName(c.id, 'color') })),
      ...BANNER_PATTERNS.filter((p) => p.id !== 'p0').map((p) => ({
        id: p.id,
        slot: 'texture' as const,
        name: formatLegacyCosmeticName(p.id, 'texture'),
      })),
      ...FRAME_CATALOG.filter((f) => f.id !== 'none').map((f) => ({
        id: f.id,
        slot: 'frame' as const,
        name: formatLegacyCosmeticName(f.id, 'frame'),
      })),
      ...FRAME_DEFS.map((f) => ({ id: f.id, slot: 'frame' as const, name: formatLegacyCosmeticName(f.id, 'frame') })),
      { id: 'rank', slot: 'frame', name: formatLegacyCosmeticName('rank', 'frame') },
      { id: 'raw_internal_id', slot: 'frame', name: formatLegacyCosmeticName('raw_internal_id', 'frame') },
    ];

    for (const entry of allKnownIds) {
      expect(entry.name.trim().length).toBeGreaterThan(2);
      expect(entry.name).not.toBe(entry.id);
      expect(entry.name).not.toMatch(/^[a-z0-9]+_[a-z0-9_]+$/);
    }
  });

  it('every official and legacy texture resolves to a CSS class with a real background-image rule in cosmetics.css', () => {
    const cosmeticsCss = readFileSync(
      resolve(process.cwd(), 'src/styles/cosmetics.css'),
      'utf-8'
    );

    const officialTextureIds = COSMETIC_CATALOG
      .filter((c) => c.slot === 'texture')
      .map((c) => c.id);
    const legacyTextureIds = BANNER_PATTERNS
      .filter((p) => p.id !== 'p0')
      .map((p) => p.id);

    expect(officialTextureIds.length).toBe(7);
    expect(legacyTextureIds.length).toBe(19);

    for (const id of [...officialTextureIds, ...legacyTextureIds]) {
      const cls = resolveTextureClass(id);
      expect(cls, `Texture ${id} debe resolver a una clase CSS`).toBeTruthy();

      const ruleMatch = cosmeticsCss.match(
        new RegExp(`\\.${cls}\\s*\\{([^}]*)\\}`)
      );
      expect(
        ruleMatch,
        `Falta la regla global .${cls} en src/styles/cosmetics.css para la textura ${id}`
      ).not.toBeNull();
      expect(
        ruleMatch![1],
        `La regla .${cls} debe definir background-image`
      ).toContain('background-image');
    }
  });

  it('selecting official, legacy, and clear textures updates the live banner preview immediately even when a banner preset was active', async () => {
    mockSb.rpc.mockImplementation((fn: string) => {
      if (fn === 'get_progression_snapshot') {
        return Promise.resolve({
          data: {
            rank: { xpTotal: 9750, rankLevel: 3, rankDivision: 3, rankId: 'sargento', daysXp: 180, setsXp: 520, progressXp: 9050 },
            equipped: {
              color: 'color_bronce',
              texture: null,
              frame: 'none',
              banner: 'banner_forja',
              title: null,
              legacyColor: 'c2',
              legacyPattern: 'p1',
            },
            unlocks: [
              { cosmeticId: 'color_bronce', slot: 'color', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'texture_malla', slot: 'texture', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'texture_cuero', slot: 'texture', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'banner_forja', slot: 'banner', unlockSource: 'rank', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'p_mesh', slot: 'legacy_banner', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'p_zigzag', slot: 'legacy_banner', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
              { cosmeticId: 'p_cube', slot: 'legacy_banner', unlockSource: 'legacy_import', unlockedAt: '2026-01-01', seenAt: '2026-01-01' },
            ],
            unseenUnlocks: [],
            migrationSummaryPending: false,
            migrationUnlocks: [],
          },
          error: null,
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    const fixture = TestBed.createComponent(BannerSelectorComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.componentInstance.activeTab.set('texture');
    fixture.detectChanges();

    // Con sistema nuevo activo y texture=null, NO debe resucitar legacyPattern='p1'
    expect(progression.equipped().texture).toBeNull();

    const el: HTMLElement = fixture.nativeElement;
    const clickTextureById = (id: string) => {
      const item = fixture.componentInstance.activeItems().find((i) => i.id === id);
      expect(item, `Textura ${id} debe existir en la pestaña Textura`).toBeDefined();
      fixture.componentInstance.selectItem(item!);
      fixture.detectChanges();
    };

    // Seleccionar textura oficial (Cuero) desactiva banner_forja y aplica banner-pattern + fc-tex-cuero
    clickTextureById('texture_cuero');
    expect(fixture.componentInstance.selectedBanner()).toBeNull();
    let layer = el.querySelector('.sticky-preview .banner-pattern');
    expect(layer).not.toBeNull();
    expect(layer!.classList.contains('fc-tex-cuero')).toBe(true);

    // Seleccionar texturas legado que antes no tenían CSS (ZigZag, Cubo 3D, Malla clásica)
    for (const [id, expectedCls] of [
      ['p_mesh', 'pat-mesh'],
      ['p_zigzag', 'pat-zigzag'],
      ['p_cube', 'pat-cube'],
    ] as const) {
      clickTextureById(id);
      layer = el.querySelector('.sticky-preview .banner-pattern');
      expect(layer, `Vista previa debe aplicar .banner-pattern para ${id}`).not.toBeNull();
      expect(layer!.classList.contains(expectedCls)).toBe(true);
    }

    // Seleccionar "Sin textura" elimina la capa de textura de la vista previa
    clickTextureById('none');
    expect(fixture.componentInstance.selectedTexture()).toBeNull();
    expect(el.querySelector('.sticky-preview .banner-pattern')).toBeNull();
  });
});

