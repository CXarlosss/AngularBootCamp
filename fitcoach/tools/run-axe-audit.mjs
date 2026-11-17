import fs from 'node:fs';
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
      { id: 'ex-2', exercise_name: 'Press Militar con Mancuernas', sets: 3, reps: '10-12', target_weight: 22, rest_seconds: 90, notes: 'Espalda apoyada' },
      { id: 'ex-3', exercise_name: 'Fondos en Paralelas', sets: 3, reps: '10-12', target_weight: 0, rest_seconds: 60, notes: '' },
      { id: 'ex-4', exercise_name: 'Extensión de Tríceps en Polea', sets: 3, reps: '12-15', target_weight: 25, rest_seconds: 60, notes: '' }
    ]
  }
];

const mockAssignedRoutine = {
  id: 'ar-1',
  client_id: 'client-123',
  routine_id: 'routine-1',
  active: true,
  routines: {
    id: 'routine-1',
    name: 'Rutina Hipertrofia Fuerza - 4 Días',
    description: 'Enfoque en sobrecarga progresiva y estética atlética',
    days: mockDays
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

  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

  await context.route('http://localhost/**', (route) => {
    const url = new URL(route.request().url());
    const filePath = path.join(distDir, url.pathname);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      const ct = ext === '.js' ? 'application/javascript; charset=utf-8' : ext === '.css' ? 'text/css; charset=utf-8' : 'application/octet-stream';
      return route.fulfill({ status: 200, contentType: ct, body: fs.readFileSync(filePath) });
    }
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: indexHtml });
  });

  await context.route('https://btfafaujqwldptlfpmfb.supabase.co/**', (route) => {
    const url = route.request().url();
    if (url.includes('/rest/v1/profiles')) {
      const prof = role === 'coach' ? mockCoachProfile : mockClientProfile;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(prof) });
    }
    if (url.includes('/rest/v1/assigned_routines')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockAssignedRoutine) });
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

  await context.addInitScript(({ role, theme, mockActiveWorkout }) => {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme_preference', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme_preference', 'dark');
    }

    if (role) {
      const userId = role === 'coach' ? 'coach-123' : 'client-123';
      const userEmail = role === 'coach' ? 'coach@fitcoach.dev' : 'atleta@fitcoach.dev';
      const session = {
        access_token: 'dummy.access.token',
        token_type: 'bearer',
        expires_in: 86400,
        expires_at: Math.floor(Date.now() / 1000) + 86400,
        refresh_token: 'dummy_refresh',
        user: {
          id: userId,
          aud: 'authenticated',
          role: 'authenticated',
          email: userEmail,
          app_metadata: { provider: 'email' },
          user_metadata: {},
          created_at: new Date().toISOString()
        }
      };
      localStorage.setItem('sb-btfafaujqwldptlfpmfb-auth-token', JSON.stringify(session));
      if (role === 'client') {
        localStorage.setItem('active_workout', JSON.stringify(mockActiveWorkout));
      }
    }
  }, { role, theme, mockActiveWorkout });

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
  console.log('=== Iniciando Auditoría Axe-core sobre Build de Producción ===\n');
  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const target of auditTargets) {
    for (const theme of ['dark', 'light']) {
      const context = await createMockContext(browser, target.role, theme);
      const page = await context.newPage();

      try {
        await page.goto(`http://localhost${target.path}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(600);

        const builder = new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);

        const axeResults = await builder.analyze();
        const violations = axeResults.violations;
        const critical = violations.filter(v => v.impact === 'critical').length;
        const serious = violations.filter(v => v.impact === 'serious').length;
        const moderate = violations.filter(v => v.impact === 'moderate').length;
        const minor = violations.filter(v => v.impact === 'minor').length;

        results.push({
          target: target.name,
          theme,
          path: target.path,
          critical,
          serious,
          moderate,
          minor,
          total: violations.length,
          violations: violations.map(v => ({ id: v.id, impact: v.impact, description: v.description }))
        });

        console.log(`[${theme.toUpperCase()}] ${target.name.padEnd(18)} -> Total Violations: ${violations.length} (Critical: ${critical}, Serious: ${serious}, Moderate: ${moderate}, Minor: ${minor})`);
      } catch (err) {
        console.error(`Error auditing ${target.name} (${theme}):`, err.message);
      } finally {
        await context.close();
      }
    }
  }

  await browser.close();
  console.log('\n=== Resumen de Auditoría Axe Completada ===');
  return results;
}

runAudit();

