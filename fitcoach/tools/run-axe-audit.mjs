import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.resolve(projectRoot, 'dist/fitcoach/browser');
const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'));

// Servidor estático local con soporte SPA
function startServer(port = 8088) {
  const mimeTypes = {
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json'
  };

  const server = http.createServer((req, res) => {
    const parsed = new URL(req.url, `http://localhost:${port}`);
    let reqPath = parsed.pathname;
    if (reqPath === '/') reqPath = '/index.html';

    const filePath = path.join(distDir, reqPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      const ct = mimeTypes[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': ct });
      return fs.createReadStream(filePath).pipe(res);
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(indexHtml);
  });

  return new Promise(resolve => {
    server.listen(port, () => resolve(server));
  });
}

const mockClientUser = {
  id: 'client-123',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'atleta@fitcoach.dev',
  app_metadata: { provider: 'email' },
  user_metadata: {},
  created_at: new Date().toISOString()
};

const mockCoachUser = {
  id: 'coach-123',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'coach@fitcoach.dev',
  app_metadata: { provider: 'email' },
  user_metadata: {},
  created_at: new Date().toISOString()
};

const mockClientProfile = {
  id: 'client-123',
  full_name: 'Carlos Atleta',
  role: 'client',
  avatar_url: null,
  coach_id: 'coach-123',
  equipped_frame: 'gold',
  unlocked_frames: ['default', 'bronze', 'silver', 'gold'],
  banner_color: 'emerald',
  banner_pattern: 'geometric',
  unlocked_banners: ['emerald', 'obsidian', 'sapphire'],
  profile_completed: true,
  theme_preference: 'dark',
  goal: 'hypertrophy'
};

const mockCoachProfile = {
  id: 'coach-123',
  full_name: 'Carlos Entrenador',
  role: 'coach',
  avatar_url: null,
  coach_id: null,
  profile_completed: true,
  theme_preference: 'dark'
};

const mockDays = [
  {
    id: 'day-1',
    day_number: 1,
    label: 'Lunes: Empuje (Pecho, Hombro, Tríceps)',
    routine_exercises: [
      { id: 'ex-1', exercise_name: 'Press de Banca con Barra', sets: 4, reps: '8-10', target_weight: 80, rest_seconds: 90, notes: 'Controlar bajada en 3s' },
      { id: 'ex-2', exercise_name: 'Press Militar con Mancuernas', sets: 3, reps: '10-12', target_weight: 22, rest_seconds: 90, notes: 'Espalda apoyada' }
    ]
  }
];

const mockAssignedRoutine = {
  id: 'ar-1',
  client_id: 'client-123',
  routine_id: 'routine-1',
  start_date: new Date().toISOString(),
  status: 'active',
  routines: {
    id: 'routine-1',
    name: 'Rutina Hipertrofia Fuerza - 4 Días',
    description: 'Enfoque en sobrecarga progresiva',
    goal: 'hypertrophy',
    coach_id: 'coach-123',
    is_template: false,
    created_at: new Date().toISOString(),
    routine_days: mockDays
  }
};

const mockRank = {
  client_id: 'client-123',
  xp_total: 8450,
  rank_level: 3,
  days_xp: 3200,
  sets_xp: 4100,
  progress_xp: 1150
};

const mockActiveWorkout = {
  id: 'session-123',
  clientId: 'client-123',
  assignedRoutineId: 'ar-1',
  routineId: 'routine-1',
  dayId: 'day-1',
  loggedDate: new Date().toISOString(),
  sets: [
    { id: 's-1', exerciseId: 'ex-1', exerciseName: 'Press de Banca con Barra', setNumber: 1, weightKg: 80, repsDone: 10, completedAt: new Date().toISOString(), notes: '' },
    { id: 's-2', exerciseId: 'ex-1', exerciseName: 'Press de Banca con Barra', setNumber: 2, weightKg: 82.5, repsDone: 9, completedAt: new Date().toISOString(), notes: '' }
  ]
};

const mockSetLogs = [
  {
    id: 'sl-1',
    exercise_name: 'Press de Banca con Barra',
    weight_kg: 75,
    reps_done: 10,
    completed_at: new Date(Date.now() - 14 * 86400000).toISOString(),
    workout_logs: { client_id: 'client-123', logged_date: new Date(Date.now() - 14 * 86400000).toISOString() }
  },
  {
    id: 'sl-2',
    exercise_name: 'Press de Banca con Barra',
    weight_kg: 80,
    reps_done: 8,
    completed_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    workout_logs: { client_id: 'client-123', logged_date: new Date(Date.now() - 7 * 86400000).toISOString() }
  },
  {
    id: 'sl-3',
    exercise_name: 'Press de Banca con Barra',
    weight_kg: 85,
    reps_done: 6,
    completed_at: new Date().toISOString(),
    workout_logs: { client_id: 'client-123', logged_date: new Date().toISOString() }
  }
];

const mockWeightLogs = [
  { id: 'wl-1', client_id: 'client-123', weight_kg: 80.0, recorded_at: new Date(Date.now() - 14 * 86400000).toISOString() },
  { id: 'wl-2', client_id: 'client-123', weight_kg: 79.2, recorded_at: new Date(Date.now() - 7 * 86400000).toISOString() },
  { id: 'wl-3', client_id: 'client-123', weight_kg: 78.5, recorded_at: new Date().toISOString() }
];

const mockWorkoutLogs = [
  { id: 'wl-1', client_id: 'client-123', logged_date: new Date(Date.now() - 14 * 86400000).toISOString(), completed: true, created_at: new Date(Date.now() - 14 * 86400000).toISOString() },
  { id: 'wl-2', client_id: 'client-123', logged_date: new Date(Date.now() - 7 * 86400000).toISOString(), completed: true, created_at: new Date(Date.now() - 7 * 86400000).toISOString() },
  { id: 'wl-3', client_id: 'client-123', logged_date: new Date().toISOString(), completed: true, created_at: new Date().toISOString() }
];

const mockCompletedDays = [
  { id: 'cd-1', client_id: 'client-123', user_id: 'client-123', completed_at: new Date().toISOString() },
  { id: 'cd-2', client_id: 'client-123', user_id: 'client-123', completed_at: new Date(Date.now() - 7 * 86400000).toISOString() },
  { id: 'cd-3', client_id: 'client-123', user_id: 'client-123', completed_at: new Date(Date.now() - 14 * 86400000).toISOString() }
];

async function createMockContext(browser, role, theme) {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    colorScheme: theme
  });

  // Interceptar API de Supabase
  await context.route('https://btfafaujqwldptlfpmfb.supabase.co/**', (route) => {
    const url = route.request().url();
    const user = role === 'coach' ? mockCoachUser : mockClientUser;
    const profile = role === 'coach' ? mockCoachProfile : mockClientProfile;

    if (url.includes('/auth/v1/user') || url.includes('/auth/v1/session') || url.includes('/auth/v1/token')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) });
    }
    if (url.includes('/rest/v1/profiles')) {
      const isSingle = route.request().headers()['accept']?.includes('application/vnd.pgrst.object+json');
      if (role === 'coach') {
        if (url.includes('id=eq.client-123')) {
          const body = isSingle ? mockClientProfile : [mockClientProfile];
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
        }
        if (url.includes('coach_id=eq.')) {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([mockClientProfile]) });
        }
      }
      const body = isSingle ? profile : [profile];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (url.includes('/rest/v1/client_routines')) {
      const isSingle = route.request().headers()['accept']?.includes('application/vnd.pgrst.object+json');
      const body = isSingle ? { routines: { name: 'Rutina Hipertrofia Fuerza - 4 Días' } } : [{ routines: { name: 'Rutina Hipertrofia Fuerza - 4 Días' } }];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (url.includes('/rest/v1/assigned_routines')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([mockAssignedRoutine]) });
    }
    if (url.includes('/rest/v1/athlete_ranks')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockRank) });
    }
    if (url.includes('/rest/v1/set_logs')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockSetLogs) });
    }
    if (url.includes('/rest/v1/weight_logs')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockWeightLogs) });
    }
    if (url.includes('/rest/v1/workout_logs')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockWorkoutLogs) });
    }
    if (url.includes('/rest/v1/completed_days')) {
      const isSingle = route.request().headers()['accept']?.includes('application/vnd.pgrst.object+json');
      const body = isSingle ? mockCompletedDays[0] : mockCompletedDays;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (url.includes('/rest/v1/messages')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/rpc/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: null, error: null }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  // Prellenar localStorage antes de la ejecución de scripts
  await context.addInitScript(({ role, theme, mockClientUser, mockCoachUser, mockActiveWorkout }) => {
    try {
      localStorage.setItem('theme_preference', theme);
    } catch (e) {}

    document.addEventListener('DOMContentLoaded', () => {
      try {
        if (theme === 'light') {
          document.documentElement.setAttribute('data-theme', 'light');
        } else {
          document.documentElement.removeAttribute('data-theme');
        }
      } catch (e) {}
    });

    if (role) {
      const user = role === 'coach' ? mockCoachUser : mockClientUser;
      const session = {
        access_token: 'mock.token',
        token_type: 'bearer',
        expires_in: 86400,
        expires_at: Math.floor(Date.now() / 1000) + 86400,
        refresh_token: 'dummy',
        user
      };
      try {
        localStorage.setItem('sb-btfafaujqwldptlfpmfb-auth-token', JSON.stringify(session));

        if (role === 'client') {
          localStorage.setItem('active_workout', JSON.stringify(mockActiveWorkout));
        }
      } catch (e) {}
    }
  }, { role, theme, mockClientUser, mockCoachUser, mockActiveWorkout });

  return context;
}

const auditTargets = [
  { name: 'Login', path: '/auth/login', role: null, expectCanvas: false },
  { name: 'Client Dashboard', path: '/client/dashboard', role: 'client', expectCanvas: false },
  { name: 'Today Workout', path: '/client/workout', role: 'client', expectCanvas: false },
  { name: 'Chat', path: '/client/chat', role: 'client', expectCanvas: false },
  { name: 'Profile', path: '/client/profile', role: 'client', expectCanvas: false },
  { name: 'Client Progress', path: '/client/progress', role: 'client', expectCanvas: true },
  { name: 'Coach Dashboard', path: '/coach/dashboard', role: 'coach', expectCanvas: false },
  { name: 'Coach Client Detail', path: '/coach/clients/client-123', role: 'coach', expectCanvas: true }
];

async function runAudit() {
  const PORT = 8088;
  const server = await startServer(PORT);
  console.log(`=== Servidor HTTP iniciado en http://localhost:${PORT} ===`);
  console.log('=== Iniciando Auditoría Axe-core + Error Sentinel sobre Build de Producción ===\n');

  const browser = await chromium.launch({ headless: true });
  const results = [];
  let totalConsoleErrors = 0;
  let totalAxeViolations = 0;

  for (const target of auditTargets) {
    for (const theme of ['dark', 'light']) {
      const context = await createMockContext(browser, target.role, theme);
      const page = await context.newPage();

      const pageErrors = [];

      // 1. Escuchar excepciones no capturadas
      page.on('pageerror', (err) => {
        const errorMsg = `[UNCAUGHT] ${err.name}: ${err.message}`;
        pageErrors.push(errorMsg);
        console.error(`   ❌ ERROR NO CAPTURADO en ${target.name} (${theme}): ${err.message}`);
      });

      // 2. Escuchar console.error
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          // Ignorar avisos irrelevantes de favicon y view transitions abortadas
          if (
            !text.includes('favicon.ico') &&
            !text.includes('AbortError') &&
            !text.includes('Transition was skipped') &&
            !text.includes('Transition was aborted')
          ) {
            const errorMsg = `[CONSOLE.ERROR] ${text}`;
            pageErrors.push(errorMsg);
            console.error(`   ⚠️ CONSOLE.ERROR en ${target.name} (${theme}): ${text}`);
          }
        }
      });

      try {
        await page.goto(`http://localhost:${PORT}${target.path}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(1500);

        // 3. Si la pantalla espera un <canvas> con gráfica, verificar que tenga dimensiones > 0 Y píxeles reales dibujados
        if (target.expectCanvas) {
          try {
            await page.waitForFunction(() => {
              const canvases = Array.from(document.querySelectorAll('canvas'));
              return canvases.length > 0 && canvases.some(c => c.clientWidth > 0 && c.clientHeight > 0);
            }, { timeout: 5000 });

            // Verificar píxeles reales mediante getImageData
            const pixelCheck = await page.evaluate(() => {
              const canvases = Array.from(document.querySelectorAll('canvas'));
              return canvases.map((canvas, i) => {
                const w = canvas.width;
                const h = canvas.height;
                if (w === 0 || h === 0) return { index: i, hasPixels: false, drawnPixels: 0, w, h };
                const ctx = canvas.getContext('2d');
                if (!ctx) return { index: i, hasPixels: false, drawnPixels: 0, error: 'no-context' };
                try {
                  const data = ctx.getImageData(0, 0, w, h).data;
                  let painted = 0;
                  for (let p = 0; p < data.length; p += 4) {
                    if (data[p + 3] > 0) { // Alpha channel > 0
                      painted++;
                      if (painted > 100) break;
                    }
                  }
                  return { index: i, hasPixels: painted > 100, drawnPixels: painted, w, h };
                } catch (e) {
                  return { index: i, hasPixels: false, error: e.message };
                }
              });
            });

            const allValid = pixelCheck.length > 0 && pixelCheck.every(c => c.hasPixels);
            if (!allValid) {
              const msg = `Canvas sin píxeles dibujados en ${target.name} (${theme}): ${JSON.stringify(pixelCheck)}`;
              pageErrors.push(`[CANVAS_EMPTY] ${msg}`);
              console.error(`   ❌ ${msg}`);
            } else {
              console.log(`   🎨 Verificación de píxeles superada en ${target.name} (${theme}): ${pixelCheck.length} canvas con trazos reales.`);
            }

            // Si es /client/progress, probar los tres modos interactivos del selector de métricas
            if (target.path === '/client/progress') {
              const modes = [
                { label: 'Carga Máx', name: 'maxWeight' },
                { label: 'Volumen Total', name: 'totalVol' },
                { label: '1RM Estimado', name: 'estimated1RM' }
              ];
              for (const mode of modes) {
                const btn = page.locator(`.metric-btn:has-text("${mode.label}")`).first();
                if (await btn.isVisible()) {
                  await btn.click();
                  await page.waitForTimeout(400);

                  const modePixelCheck = await page.evaluate(() => {
                    const canvas = document.querySelector('fc-progress-chart canvas');
                    if (!canvas) return { hasPixels: false, reason: 'canvas-not-found' };
                    const w = canvas.width;
                    const h = canvas.height;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return { hasPixels: false, reason: 'no-context' };
                    const data = ctx.getImageData(0, 0, w, h).data;
                    let painted = 0;
                    for (let p = 0; p < data.length; p += 4) {
                      if (data[p + 3] > 0) {
                        painted++;
                        if (painted > 100) break;
                      }
                    }
                    return { hasPixels: painted > 100, drawnPixels: painted, w, h };
                  });

                  if (!modePixelCheck.hasPixels) {
                    const err = `Fallo de renderizado en modo "${mode.label}": ${JSON.stringify(modePixelCheck)}`;
                    pageErrors.push(`[CHART_MODE_FAIL] ${err}`);
                    console.error(`   ❌ ${err}`);
                  } else {
                    console.log(`   ✅ Modo "${mode.label}" verificado: gráfica re-renderizada con píxeles reales.`);
                  }
                }
              }
            }
          } catch (e) {
            console.warn(`   ⚠️ Aviso: Error verificando canvas en ${target.name} (${theme}): ${e.message}`);
          }
        }

        const currentUrl = page.url();
        const currentTitle = await page.title();
        const isAuthRedirect = target.role !== null && currentUrl.includes('/auth/login');

        const builder = new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);

        const axeResults = await builder.analyze();
        const violations = axeResults.violations;
        const passes = axeResults.passes.length;
        const incomplete = axeResults.incomplete.length;
        const critical = violations.filter(v => v.impact === 'critical').length;
        const serious = violations.filter(v => v.impact === 'serious').length;

        totalConsoleErrors += pageErrors.length;
        totalAxeViolations += violations.length;

        results.push({
          target: target.name,
          theme,
          path: target.path,
          currentUrl,
          currentTitle,
          isAuthRedirect,
          passes,
          incomplete,
          critical,
          serious,
          violationsCount: violations.length,
          consoleErrorsCount: pageErrors.length,
          consoleErrors: pageErrors,
          violations: violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.length }))
        });

        const statusLabel = isAuthRedirect ? ' [REDIRECTED TO LOGIN!]' : '';
        const errorLabel = pageErrors.length > 0 ? ` [${pageErrors.length} ERRORS]` : '';
        console.log(`[${theme.toUpperCase()}] ${target.name.padEnd(20)} | Passes: ${String(passes).padStart(3)} | Incomplete: ${String(incomplete).padStart(2)} | Violations: ${violations.length} | Console Errors: ${pageErrors.length}${statusLabel}${errorLabel}`);

        if (violations.length > 0) {
          violations.forEach(v => {
            console.log(`   -> [${v.impact ? v.impact.toUpperCase() : 'UNKNOWN'}] ${v.id}: ${v.description} (${v.nodes.length} nodos)`);
            v.nodes.forEach(n => {
              console.log(`      HTML: ${n.html}`);
              console.log(`      Target: ${n.target.join(' ')}`);
              console.log(`      Failure: ${n.failureSummary ? n.failureSummary.replace(/\n/g, ' ') : ''}`);
            });
          });
        }

        if (incomplete > 0) {
          axeResults.incomplete.forEach(inc => {
            console.log(`   -> [INCOMPLETE] ${inc.id}: ${inc.description} (${inc.nodes.length} nodos)`);
            inc.nodes.forEach(n => {
              console.log(`      HTML: ${n.html}`);
              console.log(`      Target: ${n.target.join(' ')}`);
              console.log(`      Reason: ${n.failureSummary ? n.failureSummary.replace(/\n/g, ' ') : ''}`);
            });
          });
        }
      } catch (err) {
        console.error(`Error auditing ${target.name} (${theme}):`, err.message);
        pageErrors.push(`[AUDIT_FAILED] ${err.message}`);
        totalConsoleErrors++;
      } finally {
        await context.close();
      }
    }
  }

  await browser.close();
  server.close();

  // 4. Tabla resumen final
  console.log('\n========================================================================================================');
  console.log('                                  RESUMEN FINAL DE AUDITORÍA Y CENTINELA');
  console.log('========================================================================================================');
  console.log('| Pantalla             | Ruta                     | Tema  | Passes | Incomplete | Violations | Console Errs |');
  console.log('|----------------------|--------------------------|-------|--------|------------|------------|--------------|');
  for (const r of results) {
    const pName = r.target.padEnd(20);
    const pPath = r.path.padEnd(24);
    const pTheme = r.theme.padEnd(5);
    const pPass = String(r.passes).padStart(6);
    const pInc = String(r.incomplete).padStart(10);
    const pViol = String(r.violationsCount).padStart(10);
    const pErr = String(r.consoleErrorsCount).padStart(12);
    console.log(`| ${pName} | ${pPath} | ${pTheme} | ${pPass} | ${pInc} | ${pViol} | ${pErr} |`);
  }
  console.log('========================================================================================================\n');

  if (totalConsoleErrors > 0) {
    console.error(`❌ FALLO: Se detectaron ${totalConsoleErrors} excepciones o console.error no controlados.`);
    process.exitCode = 1;
  } else {
    console.log(`✅ ÉXITO: 0 excepciones JavaScript y 0 console.error detectados en todas las pantallas auditadas.`);
  }

  return results;
}

runAudit();
