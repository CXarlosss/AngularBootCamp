import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import AxeBuilder from '@axe-core/playwright';

const require = createRequire('C:/Users/Carlos/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/');
const { chromium } = require('playwright');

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
      if (role === 'coach' && url.includes('coach_id=eq.')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([mockClientProfile]) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) });
    }
    if (url.includes('/rest/v1/assigned_routines')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([mockAssignedRoutine]) });
    }
    if (url.includes('/rest/v1/athlete_ranks')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockRank) });
    }
    if (url.includes('/rest/v1/workout_logs') || url.includes('/rest/v1/completed_days')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/rest/v1/weight_logs')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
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
  { name: 'Login', path: '/auth/login', role: null },
  { name: 'Client Dashboard', path: '/client/dashboard', role: 'client' },
  { name: 'Today Workout', path: '/client/workout', role: 'client' },
  { name: 'Chat', path: '/client/chat', role: 'client' },
  { name: 'Profile', path: '/client/profile', role: 'client' },
  { name: 'Coach Dashboard', path: '/coach/dashboard', role: 'coach' },
];

async function runAudit() {
  const PORT = 8088;
  const server = await startServer(PORT);
  console.log(`=== Servidor HTTP iniciado en http://localhost:${PORT} ===`);
  console.log('=== Iniciando Auditoría Axe-core sobre Build de Producción Servido ===\n');

  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const target of auditTargets) {
    for (const theme of ['dark', 'light']) {
      const context = await createMockContext(browser, target.role, theme);
      const page = await context.newPage();

      try {
        await page.goto(`http://localhost:${PORT}${target.path}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(1500);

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
        const moderate = violations.filter(v => v.impact === 'moderate').length;
        const minor = violations.filter(v => v.impact === 'minor').length;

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
          moderate,
          minor,
          total: violations.length,
          violations: violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.length })),
          incompleteList: axeResults.incomplete.map(i => ({ id: i.id, description: i.description }))
        });

        const statusLabel = isAuthRedirect ? ' [REDIRECTED TO LOGIN!]' : '';
        console.log(`[${theme.toUpperCase()}] ${target.name.padEnd(17)} | URL: ${currentUrl.padEnd(38)} | Passes: ${String(passes).padStart(3)} | Incomplete: ${String(incomplete).padStart(2)} | Violations: ${violations.length}${statusLabel}`);

        if (violations.length > 0) {
          violations.forEach(v => {
            console.log(`   -> [${v.impact ? v.impact.toUpperCase() : 'UNKNOWN'}] ${v.id}: ${v.description} (${v.nodes.length} nodos)`);
            v.nodes.forEach(n => {
              console.log(`      Selector: ${n.target.join(' ')}`);
              console.log(`      HTML: ${n.html.slice(0, 150)}`);
              console.log(`      Summary: ${n.failureSummary}`);
            });
          });
        }
      } catch (err) {
        console.error(`Error auditing ${target.name} (${theme}):`, err.message);
      } finally {
        await context.close();
      }
    }
  }

  await browser.close();
  server.close();
  console.log('\n=== Auditoría Axe-core Completada con Éxito ===');
  return results;
}

runAudit();
