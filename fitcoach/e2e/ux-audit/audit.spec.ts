import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { AUDIT_SECTIONS, resolveSectionId } from './sections.config';
import { AUDIT_VIEWPORTS } from './viewports';
import {
  setupDevAuth,
  applyTheme,
  applyScenario,
  checkHorizontalOverflow,
  checkTouchTargets,
  runAxeAudit,
  captureAuditScreenshot
} from './audit-helpers';
import { RouteAuditResult, ThemeMode, ScenarioMode } from './types';

const targetSectionFilter = process.env.AUDIT_SECTION
  ? resolveSectionId(process.env.AUDIT_SECTION)
  : null;
const auditPhase = (process.env.AUDIT_PHASE === 'despues' ? 'despues' : 'antes') as 'antes' | 'despues';
const skipScreenshots = process.env.AUDIT_SKIP_SCREENSHOTS === 'true';
const keyRoutesOnly = process.env.AUDIT_KEY_ROUTES === 'true';

const KEY_ROUTE_PATHS = new Set([
  '/auth/login',
  '/client/dashboard',
  '/client/workout',
  '/client/progress',
  '/client/chat',
  '/client/rank',
  '/client/profile',
  '/coach/clients',
  '/coach/routine-builder'
]);
const KEY_VIEWPORT_IDS = new Set(['320x568', '390x844', '1280x800']);
const seenKeyRoutes = new Set<string>();

// Almacén de resultados globales de la corrida
const auditResultsBySection: Record<string, RouteAuditResult[]> = {};

async function seedRouteInteractiveState(page: import('@playwright/test').Page, routeName: string): Promise<void> {
  if (routeName !== 'routine-builder-editor') return;
  try {
    const nameInput = page.locator('#routine-name');
    if (await nameInput.isVisible({ timeout: 2000 })) {
      await nameInput.fill('Hipertrofia Torso / Pierna 4 días');
    }
    const addDayBtn = page.locator('button.add-day');
    if (await addDayBtn.isVisible({ timeout: 2000 })) {
      await addDayBtn.click();
      await addDayBtn.click();
      await addDayBtn.click();
      const firstDayTab = page.locator('[role="tab"].day-tab-btn').first();
      if (await firstDayTab.isVisible({ timeout: 1000 })) {
        await firstDayTab.click();
      }
    }
    const customInput = page.locator('input[placeholder*="personalizado"]');
    const addExBtn = page.locator('button.btn-add');
    if (await customInput.isVisible({ timeout: 1500 }) && await addExBtn.isVisible({ timeout: 1500 })) {
      await customInput.fill('Press de Banca con Barra');
      await addExBtn.click();
      await customInput.fill('Press Militar Mancuernas');
      await addExBtn.click();
      await customInput.fill('Remo con Barra');
      await addExBtn.click();
    }
    await page.waitForTimeout(150);
  } catch {
    // Continuar con el estado disponible si algún selector cambia
  }
}

test.describe('UX/UI Commercial Quality & Accessibility Audit', () => {
  test.afterAll(async () => {
    if (skipScreenshots && keyRoutesOnly) return;
    // Guardar resumen en disco por cada sección auditada
    for (const [sectionKey, results] of Object.entries(auditResultsBySection)) {
      if (results.length === 0) continue;
      const sectionDir = path.join(process.cwd(), 'docs', 'ux-audit', sectionKey);
      if (!fs.existsSync(sectionDir)) {
        fs.mkdirSync(sectionDir, { recursive: true });
      }

      const resultsJsonPath = path.join(sectionDir, `${auditPhase}-audit-results.json`);
      fs.writeFileSync(resultsJsonPath, JSON.stringify(results, null, 2), 'utf-8');

      // Generar markdown summary
      const summaryMdPath = path.join(sectionDir, `${auditPhase}-audit-summary.md`);
      const totalChecks = results.length;
      const overflowCount = results.filter(r => r.hasHorizontalOverflow).length;
      const criticalTouchCount = results.reduce((acc, r) => acc + r.criticalTouchTargetsCount, 0);
      const warningTouchCount = results.reduce((acc, r) => acc + r.warningTouchTargetsCount, 0);
      const axeCriticalCount = results.reduce((acc, r) => acc + r.axeCriticalCount, 0);
      const axeSeriousCount = results.reduce((acc, r) => acc + r.axeSeriousCount, 0);

      const markdown = [
        `# Auditoría UX/UI — ${sectionKey.toUpperCase()} (${auditPhase.toUpperCase()})`,
        ``,
        `> **Generado:** ${new Date().toISOString()}`,
        `> **Fase:** \`${auditPhase}\``,
        `> **Total de combinaciones (Ruta x Viewport x Tema):** ${totalChecks}`,
        ``,
        `## 📊 Resumen de Métricas Gate`,
        `| Criterio | Estado | Hallazgos |`,
        `|---|---|---|`,
        `| **Desbordamiento horizontal** | ${overflowCount === 0 ? '✅ PASS' : '❌ FAIL'} | ${overflowCount} combinaciones con scrollWidth > innerWidth |`,
        `| **Objetivos táctiles (< 24px WCAG)** | ${criticalTouchCount === 0 ? '✅ PASS' : '❌ FAIL'} | ${criticalTouchCount} elementos interactivos violan WCAG 2.2 AA (2.5.8) |`,
        `| **Objetivos táctiles (< 44px Comercial)** | ${warningTouchCount === 0 ? '✅ PASS' : '⚠️ WARN'} | ${warningTouchCount} elementos bajo estándar táctil comercial |`,
        `| **Accesibilidad (axe-core Crítico)** | ${axeCriticalCount === 0 ? '✅ PASS' : '❌ FAIL'} | ${axeCriticalCount} violaciones críticas |`,
        `| **Accesibilidad (axe-core Serio)** | ${axeSeriousCount === 0 ? '✅ PASS' : '❌ FAIL'} | ${axeSeriousCount} violaciones serias |`,
        ``,
        `## 📸 Detalle por Ruta y Viewport`,
        ...results.map(r => {
          const statusIcon = r.passedGate ? '✅ PASS' : '❌ FAIL';
          return [
            `### ${statusIcon} \`${r.routeName}\` @ \`${r.viewport}\` [Tema: ${r.theme}${r.scenario !== 'default' ? ` | ${r.scenario}` : ''}]`,
            `- **Captura:** [${path.basename(r.screenshotPath)}](${r.screenshotPath})`,
            `- **Scroll Horizontal:** ${r.hasHorizontalOverflow ? `❌ ${r.scrollWidth}px > ${r.innerWidth}px` : '✅ OK'}`,
            r.overflowIssues.length > 0 ? `  - Elementos desbordantes: ${r.overflowIssues.map(o => `\`${o.selector}\` (right: ${o.right}px)`).join(', ')}` : '',
            `- **Touch targets:** Críticos: ${r.criticalTouchTargetsCount}, Advertencias: ${r.warningTouchTargetsCount}`,
            r.touchTargetIssues.length > 0 ? `  - Fallos muestra: ${r.touchTargetIssues.slice(0, 3).map(t => `\`${t.selector}\` (${t.width}x${t.height}px)`).join('; ')}` : '',
            `- **axe-core:** Críticos: ${r.axeCriticalCount}, Serios: ${r.axeSeriousCount}`,
            r.axeIssues.length > 0 ? `  - Problemas: ${r.axeIssues.slice(0, 3).map(a => `[${a.impact}] ${a.id}: ${a.help}`).join('; ')}` : '',
            ``
          ].filter(Boolean).join('\n');
        })
      ].join('\n');

      fs.writeFileSync(summaryMdPath, markdown, 'utf-8');
    }
  });

  for (const [sectionKey, section] of Object.entries(AUDIT_SECTIONS)) {
    // Si se especificó una sección por CLI y no coincide, la saltamos
    if (targetSectionFilter && sectionKey !== targetSectionFilter) {
      continue;
    }

    test.describe(`${section.title}`, () => {
      if (!auditResultsBySection[sectionKey]) {
        auditResultsBySection[sectionKey] = [];
      }

      for (const route of section.routes) {
        if (keyRoutesOnly) {
          if (!KEY_ROUTE_PATHS.has(route.path) || seenKeyRoutes.has(route.path)) {
            continue;
          }
          seenKeyRoutes.add(route.path);
        }

        const viewports = keyRoutesOnly
          ? AUDIT_VIEWPORTS.filter((v) => KEY_VIEWPORT_IDS.has(v.id))
          : AUDIT_VIEWPORTS;

        for (const vp of viewports) {
          const themes: ThemeMode[] = ['dark', 'light'];

          for (const theme of themes) {
            test(`${route.name} @ ${vp.id} [${theme}]`, async ({ page }) => {
              // 1. Configurar viewport y autenticación
              await page.setViewportSize({ width: vp.width, height: vp.height });
              await setupDevAuth(page, route.role);

              // 2. Navegar a la ruta
              await page.goto(route.path, { waitUntil: 'domcontentloaded' });
              if (route.waitForSelector) {
                try {
                  await page.waitForSelector(route.waitForSelector, { timeout: 3000 });
                } catch {
                  // Continuar si la pantalla tiene estado vacío o de carga
                }
              }
              await page.waitForTimeout(200);
              await seedRouteInteractiveState(page, route.name);

              // 3. Aplicar tema
              await applyTheme(page, theme);

              // 4. Captura de pantalla oficial (omitida con --no-screenshots)
              const screenshotPath = skipScreenshots
                ? ''
                : await captureAuditScreenshot(page, {
                    sectionSlug: section.slug,
                    phase: auditPhase,
                    routeName: route.name,
                    viewportId: vp.id,
                    theme,
                    scenario: 'default'
                  });

              // 5. Comprobaciones de calidad técnica
              const overflow = await checkHorizontalOverflow(page);
              const touchIssues = await checkTouchTargets(page, vp.isMobile);
              const axe = await runAxeAudit(page);

              const criticalTouchCount = touchIssues.filter(t => t.level === 'FAIL_CRITICAL').length;
              const warningTouchCount = touchIssues.filter(t => t.level === 'WARNING_TOUCH').length;

              const passedGate =
                !overflow.hasOverflow &&
                criticalTouchCount === 0 &&
                axe.criticalCount === 0 &&
                axe.seriousCount === 0;

              auditResultsBySection[sectionKey].push({
                section: sectionKey,
                route: route.path,
                routeName: route.name,
                viewport: vp.id,
                theme,
                scenario: 'default',
                screenshotPath,
                hasHorizontalOverflow: overflow.hasOverflow,
                scrollWidth: overflow.scrollWidth,
                innerWidth: overflow.innerWidth,
                overflowIssues: overflow.offending,
                touchTargetIssues: touchIssues,
                criticalTouchTargetsCount: criticalTouchCount,
                warningTouchTargetsCount: warningTouchCount,
                axeCriticalCount: axe.criticalCount,
                axeSeriousCount: axe.seriousCount,
                axeIssues: axe.issues,
                passedGate
              });

              // Para línea base inicial registramos la evidencia; en iteración de verificación validamos
              if (process.env.AUDIT_STRICT === 'true') {
                expect(overflow.hasOverflow, `Scroll horizontal detectado en ${vp.id}`).toBe(false);
                expect(criticalTouchCount, `Objetivos táctiles < 24px en ${vp.id}`).toBe(0);
                expect(axe.criticalCount, `Violaciones axe críticas en ${vp.id}: ${axe.issues.filter(i => i.impact === 'critical').map(i => `${i.id} (${i.help}): ${i.targetElements.join(', ')}`).join('; ')}`).toBe(0);
                expect(axe.seriousCount, `Violaciones axe serias en ${vp.id}: ${axe.issues.filter(i => i.impact === 'serious').map(i => `${i.id} (${i.help}): ${i.targetElements.join(', ')}`).join('; ')}`).toBe(0);
              }
            });
          }

          // Escenarios extra para el viewport estándar de móvil (390x844): texto al 200% y reduced motion
          if (vp.id === '390x844') {
            const extraScenarios: ScenarioMode[] = ['text-200', 'reduced-motion'];
            for (const scenario of extraScenarios) {
              test(`${route.name} @ ${vp.id} [dark -- ${scenario}]`, async ({ page }) => {
                await page.setViewportSize({ width: vp.width, height: vp.height });
                await setupDevAuth(page, route.role);
                await page.goto(route.path, { waitUntil: 'domcontentloaded' });
                await page.waitForTimeout(200);
                await seedRouteInteractiveState(page, route.name);
                await applyTheme(page, 'dark');
                await applyScenario(page, scenario);

                const screenshotPath = skipScreenshots
                  ? ''
                  : await captureAuditScreenshot(page, {
                      sectionSlug: section.slug,
                      phase: auditPhase,
                      routeName: route.name,
                      viewportId: vp.id,
                      theme: 'dark',
                      scenario
                    });

                const overflow = await checkHorizontalOverflow(page);
                const touchIssues = await checkTouchTargets(page, true);
                const axe = await runAxeAudit(page);

                const criticalTouchCount = touchIssues.filter(t => t.level === 'FAIL_CRITICAL').length;
                const warningTouchCount = touchIssues.filter(t => t.level === 'WARNING_TOUCH').length;

                auditResultsBySection[sectionKey].push({
                  section: sectionKey,
                  route: route.path,
                  routeName: route.name,
                  viewport: `${vp.id}-${scenario}`,
                  theme: 'dark',
                  scenario,
                  screenshotPath,
                  hasHorizontalOverflow: overflow.hasOverflow,
                  scrollWidth: overflow.scrollWidth,
                  innerWidth: overflow.innerWidth,
                  overflowIssues: overflow.offending,
                  touchTargetIssues: touchIssues,
                  criticalTouchTargetsCount: criticalTouchCount,
                  warningTouchTargetsCount: warningTouchCount,
                  axeCriticalCount: axe.criticalCount,
                  axeSeriousCount: axe.seriousCount,
                  axeIssues: axe.issues,
                  passedGate: !overflow.hasOverflow && criticalTouchCount === 0 && axe.criticalCount === 0 && axe.seriousCount === 0
                });

                if (process.env.AUDIT_STRICT === 'true') {
                  expect(overflow.hasOverflow, `Scroll horizontal detectado en ${vp.id} (${scenario})`).toBe(false);
                  expect(criticalTouchCount, `Objetivos táctiles < 24px en ${vp.id} (${scenario})`).toBe(0);
                  expect(axe.criticalCount, `Violaciones axe críticas en ${vp.id} (${scenario})`).toBe(0);
                  expect(axe.seriousCount, `Violaciones axe serias en ${vp.id} (${scenario})`).toBe(0);
                }
              });
            }
          }
        }
      }
    });
  }
});

