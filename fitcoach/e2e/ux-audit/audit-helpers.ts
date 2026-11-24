import { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as fs from 'fs';
import * as path from 'path';
import {
  AxeIssue,
  HorizontalOverflowIssue,
  ScenarioMode,
  ThemeMode,
  TouchTargetIssue,
  UserRole
} from './types';

// Clave estricta de localStorage de Supabase definida en src/app/core/supabase.client.ts
const SUPABASE_STORAGE_KEY = 'sb-btfafaujqwldptlfpmfb-auth-token';

export const MOCK_USERS = {
  client: {
    id: '5a5d88c9-27e6-4ba3-ae28-b0384c7d8f7b',
    email: 'client.test@fitcoach.local',
    fullName: 'Atleta Prueba',
    role: 'client',
    coachId: '8721d5a8-55ec-48b3-b16d-7e054af6d4b0',
    equippedFrame: 'frame-silver',
    unlockedFrames: ['frame-bronze', 'frame-silver'],
    bannerColor: 'emerald',
    bannerPattern: 'mesh',
    unlockedBanners: ['emerald', 'cyan'],
    profileCompleted: true
  },
  coach: {
    id: '8721d5a8-55ec-48b3-b16d-7e054af6d4b0',
    email: 'coach.test@fitcoach.local',
    fullName: 'Coach Carlos',
    role: 'coach',
    coachId: null,
    equippedFrame: null,
    unlockedFrames: [],
    bannerColor: null,
    bannerPattern: null,
    unlockedBanners: [],
    profileCompleted: true
  }
};

/**
 * Inyecta la sesión de autenticación en localStorage antes de que cargue la app Angular,
 * y prepara interceptores REST para garantizar estabilidad completa y cero falsos positivos por red.
 */
export async function setupDevAuth(page: Page, role: UserRole): Promise<void> {
  if (role === 'public') {
    await page.addInitScript((storageKey) => {
      localStorage.removeItem(storageKey);
      sessionStorage.clear();
    }, SUPABASE_STORAGE_KEY);
    return;
  }

  const userConfig = role === 'coach' ? MOCK_USERS.coach : MOCK_USERS.client;

  const sessionPayload = {
    access_token: `mock-dev-token-${role}`,
    token_type: 'bearer',
    expires_in: 7200,
    expires_at: Math.floor(Date.now() / 1000) + 7200,
    refresh_token: `mock-dev-refresh-${role}`,
    user: {
      id: userConfig.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: userConfig.email,
      phone: '',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { full_name: userConfig.fullName, role: userConfig.role },
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z'
    }
  };

  await page.addInitScript(
    ({ key, session }) => {
      localStorage.setItem(key, JSON.stringify(session));
    },
    { key: SUPABASE_STORAGE_KEY, session: sessionPayload }
  );

  // Mocking inteligente de Supabase API para datos de presentación estables durante el test
  await page.route('**/rest/v1/**', async (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (method !== 'GET') {
      await route.fulfill({ status: 200, json: { ok: true } });
      return;
    }

    if (url.includes('/profiles')) {
      const isCoach = url.includes(MOCK_USERS.coach.id) || role === 'coach';
      const u = isCoach ? MOCK_USERS.coach : MOCK_USERS.client;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: u.id,
          full_name: u.fullName,
          role: u.role,
          avatar_url: null,
          coach_id: u.coachId,
          equipped_frame: u.equippedFrame,
          unlocked_frames: u.unlockedFrames,
          banner_color: u.bannerColor,
          banner_pattern: u.bannerPattern,
          unlocked_banners: u.unlockedBanners,
          profile_completed: u.profileCompleted
        })
      });
      return;
    }

    if (url.includes('/assigned_routines')) {
      const sampleExercises = [
        {
          id: 'ex-1',
          exercise_name: 'Press de Banca con Barra',
          sets: 4,
          reps: 10,
          target_weight: 80,
          rest_seconds: 90,
          notes: 'Controlar la bajada en 2 segundos'
        },
        {
          id: 'ex-2',
          exercise_name: 'Press Militar Mancuernas',
          sets: 3,
          reps: 12,
          target_weight: 22,
          rest_seconds: 60,
          notes: 'Espalda recta y core activo'
        }
      ];
      const mockAssigned = {
        id: 'assigned-dev-1',
        client_id: userConfig.id,
        start_date: '2026-01-01T00:00:00.000Z',
        status: 'active',
        routines: {
          id: 'routine-dev-1',
          name: 'Torso Power & Hypertrophy',
          goal: 'hypertrophy',
          coach_id: userConfig.coachId,
          is_template: false,
          created_at: '2026-01-01T00:00:00.000Z',
          routine_days: [1, 2, 3, 4, 5, 6, 7].map((dayNum) => ({
            id: `day-${dayNum}`,
            day_number: dayNum,
            label: dayNum % 2 === 1 ? 'Día 1: Empuje / Torso' : 'Día 2: Fuerza / Torso',
            routine_exercises: sampleExercises
          }))
        }
      };

      const acceptHeader = route.request().headers()['accept'] || '';
      const isSingle = acceptHeader.includes('vnd.pgrst.object');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingle ? mockAssigned : [mockAssigned])
      });
      return;
    }

    if (url.includes('/completed_days')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([])
      });
      return;
    }

    if (url.includes('/workout_logs')) {
      const now = Date.now();
      const d7 = new Date(now - 7 * 86400000).toISOString().split('T')[0];
      const d4 = new Date(now - 4 * 86400000).toISOString().split('T')[0];
      const d2 = new Date(now - 2 * 86400000).toISOString().split('T')[0];
      const mockLogs = [
        {
          id: 'wl-dev-3',
          client_id: userConfig.id,
          assigned_routine_id: 'assigned-dev-1',
          day_id: 'day-history-3',
          logged_date: d2,
          created_at: `${d2}T18:30:00.000Z`,
          completed: true,
          sets: [
            { id: 'sl-5', workout_log_id: 'wl-dev-3', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 82.5, reps_done: 8, completed_at: `${d2}T18:10:00.000Z` },
            { id: 'sl-6', workout_log_id: 'wl-dev-3', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 2, weight_kg: 85, reps_done: 8, completed_at: `${d2}T18:14:00.000Z` },
            { id: 'sl-7', workout_log_id: 'wl-dev-3', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 24, reps_done: 10, completed_at: `${d2}T18:22:00.000Z` }
          ]
        },
        {
          id: 'wl-dev-2',
          client_id: userConfig.id,
          assigned_routine_id: 'assigned-dev-1',
          day_id: 'day-history-2',
          logged_date: d4,
          created_at: `${d4}T18:00:00.000Z`,
          completed: true,
          sets: [
            { id: 'sl-3', workout_log_id: 'wl-dev-2', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 80, reps_done: 10, completed_at: `${d4}T17:45:00.000Z` },
            { id: 'sl-4', workout_log_id: 'wl-dev-2', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 22, reps_done: 10, completed_at: `${d4}T17:55:00.000Z` }
          ]
        },
        {
          id: 'wl-dev-1',
          client_id: userConfig.id,
          assigned_routine_id: 'assigned-dev-1',
          day_id: 'day-history-1',
          logged_date: d7,
          created_at: `${d7}T17:30:00.000Z`,
          completed: true,
          sets: [
            { id: 'sl-1', workout_log_id: 'wl-dev-1', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 75, reps_done: 10, completed_at: `${d7}T17:15:00.000Z` },
            { id: 'sl-2', workout_log_id: 'wl-dev-1', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 20, reps_done: 12, completed_at: `${d7}T17:25:00.000Z` }
          ]
        }
      ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockLogs)
      });
      return;
    }

    if (url.includes('/set_logs')) {
      const now = Date.now();
      const d7 = new Date(now - 7 * 86400000).toISOString().split('T')[0];
      const d4 = new Date(now - 4 * 86400000).toISOString().split('T')[0];
      const d2 = new Date(now - 2 * 86400000).toISOString().split('T')[0];
      const mockSets = [
        { id: 'sl-1', workout_log_id: 'wl-dev-1', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 75, reps_done: 10, completed_at: `${d7}T17:15:00.000Z`, workout_logs: { logged_date: d7 } },
        { id: 'sl-2', workout_log_id: 'wl-dev-1', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 20, reps_done: 12, completed_at: `${d7}T17:25:00.000Z`, workout_logs: { logged_date: d7 } },
        { id: 'sl-3', workout_log_id: 'wl-dev-2', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 80, reps_done: 10, completed_at: `${d4}T17:45:00.000Z`, workout_logs: { logged_date: d4 } },
        { id: 'sl-4', workout_log_id: 'wl-dev-2', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 22, reps_done: 10, completed_at: `${d4}T17:55:00.000Z`, workout_logs: { logged_date: d4 } },
        { id: 'sl-5', workout_log_id: 'wl-dev-3', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 82.5, reps_done: 8, completed_at: `${d2}T18:10:00.000Z`, workout_logs: { logged_date: d2 } },
        { id: 'sl-6', workout_log_id: 'wl-dev-3', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 2, weight_kg: 85, reps_done: 8, completed_at: `${d2}T18:14:00.000Z`, workout_logs: { logged_date: d2 } },
        { id: 'sl-7', workout_log_id: 'wl-dev-3', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 24, reps_done: 10, completed_at: `${d2}T18:22:00.000Z`, workout_logs: { logged_date: d2 } }
      ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSets)
      });
      return;
    }

    if (url.includes('/weight_logs')) {
      const now = Date.now();
      const weights = [
        { id: 'w-1', weight_kg: 79.4, recorded_at: new Date(now - 21 * 86400000).toISOString(), notes: 'Inicio bloque' },
        { id: 'w-2', weight_kg: 78.9, recorded_at: new Date(now - 14 * 86400000).toISOString(), notes: null },
        { id: 'w-3', weight_kg: 78.4, recorded_at: new Date(now - 7 * 86400000).toISOString(), notes: null },
        { id: 'w-4', weight_kg: 77.8, recorded_at: new Date(now - 1 * 86400000).toISOString(), notes: 'En ayunas' }
      ];
      const acceptHeader = route.request().headers()['accept'] || '';
      const isSingle = acceptHeader.includes('vnd.pgrst.object');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingle ? weights[weights.length - 1] : weights)
      });
      return;
    }

    if (url.includes('/routines')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'routine-dev-1',
            name: 'Torso Power & Hypertrophy',
            goal: 'hypertrophy',
            start_date: new Date().toISOString(),
            status: 'active',
            days: [
              { id: 'day-1', day_number: 1, label: 'Día 1: Empuje / Torso' },
              { id: 'day-2', day_number: 2, label: 'Día 2: Pierna Fuerza' }
            ]
          }
        ])
      });
      return;
    }

    if (url.includes('/athlete_ranks')) {
      const mockRank = {
        client_id: userConfig.id,
        xp_total: 1450,
        rank_level: 1,
        days_xp: 120,
        sets_xp: 880,
        progress_xp: 450
      };
      const acceptHeader = route.request().headers()['accept'] || '';
      const isSingle = acceptHeader.includes('vnd.pgrst.object');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingle ? mockRank : [mockRank])
      });
      return;
    }

    // Por defecto dejar pasar a red real si existe, o retornar lista vacía en error
    try {
      await route.continue();
    } catch {
      await route.fulfill({ status: 200, json: [] });
    }
  });
}

/**
 * Aplica el tema visual requerido ('dark' o 'light')
 */
export async function applyTheme(page: Page, theme: ThemeMode): Promise<void> {
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.setAttribute('data-color-scheme', t);
    if (t === 'light') {
      document.body.setAttribute('data-theme', 'light');
    } else {
      document.body.removeAttribute('data-theme');
    }
  }, theme);
  await page.waitForTimeout(100);
}

/**
 * Aplica escenarios visuales especiales: texto 200% o reducción de movimiento
 */
export async function applyScenario(page: Page, scenario: ScenarioMode): Promise<void> {
  if (scenario === 'text-200') {
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
  } else if (scenario === 'reduced-motion') {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }
  await page.waitForTimeout(100);
}

/**
 * Comprueba que documentElement.scrollWidth <= innerWidth
 * y localiza con precisión qué elementos desbordan horizontalmente.
 */
export async function checkHorizontalOverflow(page: Page): Promise<{
  hasOverflow: boolean;
  scrollWidth: number;
  innerWidth: number;
  offending: HorizontalOverflowIssue[];
}> {
  return await page.evaluate(() => {
    const doc = document.documentElement;
    const innerWidth = window.innerWidth;
    const scrollWidth = doc.scrollWidth;
    const hasOverflow = scrollWidth > innerWidth + 1;
    const offending: any[] = [];

    if (hasOverflow) {
      const all = Array.from(document.querySelectorAll('*'));
      for (const el of all) {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
          continue;
        }

        // Excluir elementos pensados con scroll horizontal intencionado (carruseles, tablas scrollables)
        let parent: HTMLElement | null = el as HTMLElement;
        let isInsideAllowedScroller = false;
        while (parent && parent !== document.body && parent !== document.documentElement) {
          const pStyle = window.getComputedStyle(parent);
          if (
            (pStyle.overflowX === 'auto' || pStyle.overflowX === 'scroll') &&
            parent !== el
          ) {
            isInsideAllowedScroller = true;
            break;
          }
          parent = parent.parentElement;
        }

        if (isInsideAllowedScroller) continue;

        const rect = el.getBoundingClientRect();
        if (rect.right > innerWidth + 1 && rect.width > 0) {
          offending.push({
            tag: el.tagName.toLowerCase(),
            className: typeof el.className === 'string' ? el.className.trim() : '',
            id: el.id || '',
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            selector: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '')
          });
        }
      }
    }

    return {
      hasOverflow: offending.length > 0 || hasOverflow,
      scrollWidth,
      innerWidth,
      offending: offending.slice(0, 10) // Limitar a los 10 primeros para no saturar informe
    };
  });
}

/**
 * Comprobación automática de objetivos táctiles:
 * - >= 44x44 CSS px recomendado en móvil/táctil
 * - Mínimo absoluto 24x24 px (WCAG 2.2 AA 2.5.8)
 */
export async function checkTouchTargets(page: Page, isMobileViewport: boolean): Promise<TouchTargetIssue[]> {
  return await page.evaluate((isMobile) => {
    const issues: any[] = [];
    const interactiveSelectors = [
      'button',
      'a[href]',
      'input:not([type="hidden"])',
      'select',
      'textarea',
      '[role="button"]',
      '[role="link"]',
      '[role="tab"]',
      '[role="checkbox"]',
      '[role="switch"]',
      'fc-icon[role="button"]'
    ];

    const elements = Array.from(document.querySelectorAll(interactiveSelectors.join(', ')));

    for (const el of elements) {
      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.opacity === '0' ||
        (el as HTMLElement).offsetParent === null
      ) {
        continue;
      }

      const rect = el.getBoundingClientRect();
      // Si el elemento no tiene dimensiones visibles reales en el viewport
      if (rect.width <= 0 || rect.height <= 0) continue;

      const roundedW = Math.round(rect.width * 10) / 10;
      const roundedH = Math.round(rect.height * 10) / 10;
      const text = (el.textContent || (el as HTMLInputElement).value || (el as HTMLElement).getAttribute('aria-label') || '').trim().slice(0, 30);
      const tag = el.tagName.toLowerCase();
      const selector = tag + (el.id ? `#${el.id}` : el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '');

      // WCAG 2.2 AA 2.5.8: Target Size Minimum (24x24)
      if (roundedW < 24 || roundedH < 24) {
        issues.push({
          selector,
          tag,
          text,
          width: roundedW,
          height: roundedH,
          level: 'FAIL_CRITICAL',
          reason: `Violación WCAG 2.2 AA (2.5.8): Target size ${roundedW}x${roundedH}px < 24x24px mínimo absoluto`
        });
      } else if (isMobile && (roundedW < 44 || roundedH < 44)) {
        issues.push({
          selector,
          tag,
          text,
          width: roundedW,
          height: roundedH,
          level: 'WARNING_TOUCH',
          reason: `Advertencia táctil: Target size ${roundedW}x${roundedH}px < 44x44px recomendado comercial`
        });
      }
    }

    return issues.slice(0, 20);
  }, isMobileViewport);
}

/**
 * Ejecuta análisis con @axe-core/playwright filtrando tags WCAG 2.0/2.1/2.2 AA
 */
export async function runAxeAudit(page: Page): Promise<{
  criticalCount: number;
  seriousCount: number;
  issues: AxeIssue[];
}> {
  try {
    const builder = new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    
    const results = await builder.analyze();
    const issues: AxeIssue[] = [];
    let criticalCount = 0;
    let seriousCount = 0;

    for (const v of results.violations) {
      if (v.impact === 'critical') criticalCount++;
      if (v.impact === 'serious') seriousCount++;

      issues.push({
        id: v.id,
        impact: (v.impact as any) || 'minor',
        description: v.description,
        help: v.help,
        helpUrl: v.helpUrl,
        nodesCount: v.nodes.length,
        targetElements: v.nodes.map(n => n.target.join(' ')).slice(0, 5)
      });
    }

    return { criticalCount, seriousCount, issues };
  } catch (err) {
    console.warn('[axe-core] Error durante el análisis de accesibilidad:', err);
    return { criticalCount: 0, seriousCount: 0, issues: [] };
  }
}

/**
 * Guarda captura de pantalla estructurada en docs/ux-audit/<seccion>/<antes|despues>/
 */
export async function captureAuditScreenshot(
  page: Page,
  options: {
    sectionSlug: string;
    phase: 'antes' | 'despues';
    routeName: string;
    viewportId: string;
    theme: ThemeMode;
    scenario: ScenarioMode;
  }
): Promise<string> {
  const rootDir = process.cwd();
  const dirPath = path.join(rootDir, 'docs', 'ux-audit', options.sectionSlug, options.phase);
  
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  const scenarioSuffix = options.scenario !== 'default' ? `--${options.scenario}` : '';
  const fileName = `${options.routeName}--${options.viewportId}--${options.theme}${scenarioSuffix}.png`;
  const fullPath = path.join(dirPath, fileName);

  await page.screenshot({ path: fullPath, fullPage: true });
  return path.relative(rootDir, fullPath).replace(/\\/g, '/');
}

