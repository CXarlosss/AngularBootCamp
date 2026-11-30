import { test, expect, Page } from '@playwright/test';
import { setupDevAuth, applyTheme } from './audit-helpers';

async function triggerCelebrationModal(page: Page, name = 'Centurión Épico'): Promise<void> {
  await page.evaluate((unlockName) => {
    const host = document.querySelector('app-unlock-celebration');
    const ngApi = (window as any).ng;
    if (!host || !ngApi?.getComponent) {
      throw new Error('Angular dev helper ng.getComponent no disponible sobre app-unlock-celebration');
    }
    const cmp = ngApi.getComponent(host);
    cmp.svc.celebrate({
      id: 'e2e-unlock-1',
      type: 'rank',
      name: unlockName,
      emoji: '🛡️',
      description: 'Desbloqueo verificado por test E2E',
      rarity: 'epic'
    });
    if (ngApi.applyChanges) {
      ngApi.applyChanges(host);
      const layoutHost = document.querySelector('fc-client-layout');
      if (layoutHost) ngApi.applyChanges(layoutHost);
    }
  }, name);
}

async function expectShellInertState(page: Page, expectedInert: boolean): Promise<void> {
  const states = await page.evaluate(() => {
    const selectors = ['aside.sidebar', 'main#main-content', 'nav.bottom-nav', 'a.skip-link'];
    return selectors.map((sel) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      return {
        sel,
        exists: !!el,
        inertProp: el ? Boolean((el as any).inert) : false,
        inertAttr: el ? el.hasAttribute('inert') : false,
        ariaHidden: el ? el.getAttribute('aria-hidden') : null
      };
    });
  });

  for (const s of states) {
    expect(s.exists, `Elemento ${s.sel} debe existir en el shell`).toBe(true);
    expect(s.inertProp, `${s.sel} inert property`).toBe(expectedInert);
    expect(s.inertAttr, `${s.sel} inert attribute`).toBe(expectedInert);
    expect(s.ariaHidden, `${s.sel} aria-hidden`).toBe(expectedInert ? 'true' : null);
  }
}

test.describe('Accesibilidad añadida: Modal de Celebración ([inert] + foco), role="log" y role="progressbar"', () => {
  test('Modal de celebración: aplica y retira [inert] y restaura foco al disparador (botón, Escape y navegación)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setupDevAuth(page, 'client', 'normal');
    await page.goto('/client/dashboard', { waitUntil: 'networkidle' });
    await applyTheme(page, 'dark');

    // Estado inicial: ningún contenedor del shell está inert
    await expectShellInertState(page, false);

    // Disparador real dentro de <main>
    const trigger = page.locator('main#main-content a.banner-edit-btn').first();
    await expect(trigger).toBeVisible();

    // ── 1) Cierre mediante botón ("Ver más tarde") ──
    await trigger.focus();
    await expect(trigger).toBeFocused();

    await triggerCelebrationModal(page, 'Cierre por botón');
    const dialog = page.locator('[role="dialog"][aria-modal="true"]');
    await expect(dialog).toBeVisible();
    await expectShellInertState(page, true);
    await expect(page.locator('.uc-btn-primary')).toBeFocused();

    await page.locator('.uc-btn-ghost').click();
    await expect(dialog).toBeHidden();
    await expectShellInertState(page, false);
    await expect(trigger).toBeFocused();

    // ── 2) Cierre mediante tecla Escape ──
    await trigger.focus();
    await expect(trigger).toBeFocused();

    await triggerCelebrationModal(page, 'Cierre por Escape');
    await expect(dialog).toBeVisible();
    await expectShellInertState(page, true);
    await expect(page.locator('.uc-btn-primary')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expectShellInertState(page, false);
    await expect(trigger).toBeFocused();

    // ── 3) Navegación imperativa (ej. completar entreno -> /client/progress): la celebración NO se pierde, se encola y permanece visible ──
    await page.goto('/client/workout', { waitUntil: 'networkidle' });
    await triggerCelebrationModal(page, 'Ascenso tras entreno');
    await expect(dialog).toBeVisible();
    await expectShellInertState(page, true);

    await page.evaluate(() => {
      const layoutHost = document.querySelector('fc-client-layout');
      const cmp = (window as any).ng?.getComponent?.(layoutHost);
      cmp.router.navigate(['/client/progress']);
    });
    await expect(page).toHaveURL(/\/client\/progress/);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.uc-item-name')).toContainText('Ascenso tras entreno');
    await expectShellInertState(page, true);

    await page.locator('.uc-btn-ghost').click();
    await expect(dialog).toBeHidden();
    await expectShellInertState(page, false);
    expect(await page.evaluate(() => localStorage.getItem('fc_pending_unlock_celebration'))).toBeNull();

    // ── 4) Navegación atrás del usuario (popstate / goBack): retira [inert], conserva pendiente y reaparece en siguiente visita ──
    await page.locator('nav.bottom-nav a[href="/client/profile"]').click();
    await expect(page).toHaveURL(/\/client\/profile/);
    await expectShellInertState(page, false);

    const profileTrigger = page.locator('main#main-content a.menu-item').first();
    await expect(profileTrigger).toBeVisible();
    await profileTrigger.focus();

    await triggerCelebrationModal(page, 'Pendiente tras popstate');
    await expect(dialog).toBeVisible();
    await expectShellInertState(page, true);

    await page.goBack();
    await expect(page).toHaveURL(/\/client\/progress/);
    await expect(dialog).toBeHidden();
    await expectShellInertState(page, false);
    expect(await page.evaluate(() => localStorage.getItem('fc_pending_unlock_celebration'))).toContain('Pendiente tras popstate');

    // Simular siguiente visita (recarga): el desbloqueo no visto reaparece hasta confirmación explícita
    await page.reload({ waitUntil: 'networkidle' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.uc-item-name')).toContainText('Pendiente tras popstate');
    await expectShellInertState(page, true);

    await page.locator('.uc-btn-ghost').click();
    await expect(dialog).toBeHidden();
    await expectShellInertState(page, false);
    expect(await page.evaluate(() => localStorage.getItem('fc_pending_unlock_celebration'))).toBeNull();
  });

  test('CLS bajo estrés con título largo (50+ caracteres + emojis) en /client/workout es <= 0.01', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      (window as any).__stressCls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as any[]) {
          if (!e.hadRecentInput) (window as any).__stressCls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await setupDevAuth(page, 'client', 'extreme');
    await page.goto('/client/workout', { waitUntil: 'networkidle' });
    await applyTheme(page, 'dark');
    await page.waitForTimeout(500);

    const titleText = await page.locator('h1.workout-title').textContent();
    expect((titleText ?? '').trim().length).toBeGreaterThan(25);
    const cls = await page.evaluate(() => (window as any).__stressCls);
    expect(cls, `CLS en /client/workout con título largo debe ser <= 0.01 (obtenido: ${cls})`).toBeLessThanOrEqual(0.01);
  });

  test('.messages-area tiene role="log" + aria-label y todos los role="progressbar" tienen aria-label', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setupDevAuth(page, 'client', 'normal');

    // 1. Verificar .messages-area en /client/chat
    await page.goto('/client/chat', { waitUntil: 'networkidle' });
    const msgArea = page.locator('.messages-area').first();
    await expect(msgArea).toBeVisible();
    await expect(msgArea).toHaveAttribute('role', 'log');
    const msgLabel = await msgArea.getAttribute('aria-label');
    expect((msgLabel ?? '').trim().length).toBeGreaterThan(0);

    // 2. Verificar todos los role="progressbar" en dashboard, rank y profile
    for (const route of ['/client/dashboard', '/client/rank', '/client/profile']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const bars = page.locator('[role="progressbar"]');
      const count = await bars.count();
      expect(count, `Debe haber al menos un progressbar en ${route}`).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        const label = await bars.nth(i).getAttribute('aria-label');
        expect((label ?? '').trim().length, `role="progressbar" #${i} en ${route} requiere aria-label`).toBeGreaterThan(0);
      }
    }
  });
});

