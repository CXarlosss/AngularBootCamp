import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { AUDIT_SECTIONS } from './sections.config';
import {
  setupDevAuth,
  applyTheme,
  checkHorizontalOverflow,
  checkTouchTargets,
  runAxeAudit,
  StressMode
} from './audit-helpers';

/**
 * Suite de Estrés Global (11 secciones):
 * Valida todas las secciones bajo:
 *  - 'empty': 0 elementos (estados vacíos)
 *  - 'extreme': nombres 40+ chars, emojis, números grandes (999.999 XP / 999.5 kg) y 200 elementos
 */
const STRESS_VIEWPORTS = [
  { id: '320x568', width: 320, height: 568, isMobile: true },
  { id: '1440x900', width: 1440, height: 900, isMobile: false }
];

const STRESS_MODES: StressMode[] = ['empty', 'extreme'];

interface StressResult {
  section: string;
  routeName: string;
  mode: StressMode;
  viewport: string;
  hasHorizontalOverflow: boolean;
  criticalTouchCount: number;
  warningTouchCount: number;
  axeCriticalCount: number;
  axeSeriousCount: number;
  passed: boolean;
}

const results: StressResult[] = [];

test.describe('FitCoach Global Stress Fixtures Audit (11 Sections)', () => {
  test.afterAll(() => {
    const outDir = path.join(process.cwd(), 'docs', 'ux-audit');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, 'stress-audit-results.json'),
      JSON.stringify(results, null, 2),
      'utf-8'
    );
  });

  for (const [sectionKey, section] of Object.entries(AUDIT_SECTIONS)) {
    for (const route of section.routes) {
      for (const mode of STRESS_MODES) {
        for (const vp of STRESS_VIEWPORTS) {
          test(`[${sectionKey}] ${route.name} @ ${vp.id} [stress:${mode}]`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await setupDevAuth(page, route.role, mode);
            await page.goto(route.path, { waitUntil: 'domcontentloaded' });
            await page.waitForTimeout(300);
            await applyTheme(page, 'dark');

            const overflow = await checkHorizontalOverflow(page);
            const touchIssues = await checkTouchTargets(page, vp.isMobile);
            const axe = await runAxeAudit(page);

            const criticalTouchCount = touchIssues.filter(t => t.level === 'FAIL_CRITICAL').length;
            const warningTouchCount = touchIssues.filter(t => t.level === 'WARNING_TOUCH').length;
            const passed =
              !overflow.hasOverflow &&
              criticalTouchCount === 0 &&
              axe.criticalCount === 0 &&
              axe.seriousCount === 0;

            results.push({
              section: sectionKey,
              routeName: route.name,
              mode,
              viewport: vp.id,
              hasHorizontalOverflow: overflow.hasOverflow,
              criticalTouchCount,
              warningTouchCount,
              axeCriticalCount: axe.criticalCount,
              axeSeriousCount: axe.seriousCount,
              passed
            });

            expect(overflow.hasOverflow, `Overflow en ${route.name} (${mode} @ ${vp.id}): ${JSON.stringify(overflow.offending)}`).toBe(false);
            expect(criticalTouchCount, `Touch <24px en ${route.name} (${mode} @ ${vp.id}): ${JSON.stringify(touchIssues.filter(t => t.level === 'FAIL_CRITICAL'))}`).toBe(0);
            expect(axe.criticalCount, `Axe crítico en ${route.name} (${mode} @ ${vp.id}): ${JSON.stringify(axe.issues.filter(i => i.impact === 'critical'))}`).toBe(0);
            expect(axe.seriousCount, `Axe serio en ${route.name} (${mode} @ ${vp.id}): ${JSON.stringify(axe.issues.filter(i => i.impact === 'serious'))}`).toBe(0);
          });
        }
      }
    }
  }
});

