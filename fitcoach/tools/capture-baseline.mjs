import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire('C:/Users/Carlos/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/');
const { chromium } = require('playwright');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.resolve(projectRoot, 'dist/fitcoach/browser');
const outputDir = path.resolve(projectRoot, process.env.OUTPUT_DIR || 'docs/ux-baseline');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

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
  },
  {
    id: 'day-2',
    day_number: 3,
    label: 'Miércoles: Tirón (Espalda, Bíceps)',
    routine_exercises: [
      { id: 'ex-5', exercise_name: 'Dominadas Pronas', sets: 4, reps: '8', target_weight: 0, rest_seconds: 90, notes: '' },
      { id: 'ex-6', exercise_name: 'Remo con Barra Pendlay', sets: 4, reps: '8-10', target_weight: 70, rest_seconds: 90, notes: '' }
    ]
  },
  {
    id: 'day-3',
    day_number: 5,
    label: 'Viernes: Pierna Completa',
    routine_exercises: [
      { id: 'ex-7', exercise_name: 'Sentadilla Trasera', sets: 4, reps: '6-8', target_weight: 100, rest_seconds: 120, notes: '' },
      { id: 'ex-8', exercise_name: 'Peso Muerto Rumano', sets: 3, reps: '10', target_weight: 80, rest_seconds: 90, notes: '' }
    ]
  }
];

const mockAssignedRoutine = {
  id: 'assigned-1',
  client_id: 'client-123',
  start_date: new Date(Date.now() - 14 * 86400000).toISOString(),
  status: 'active',
  routines: {
    id: 'routine-1',
    name: 'Cimientos 2026 · Hipertrofia & Fuerza',
    goal: 'hypertrophy',
    coach_id: 'coach-123',
    is_template: false,
    created_at: '2026-05-01T00:00:00Z',
    routine_days: mockDays
  }
};

const mockRank = {
  athlete_id: 'client-123',
  xp_total: 1850,
  rank_level: 2,
  days_xp: 650,
  sets_xp: 950,
  progress_xp: 250
};

const mockClients = [
  {
    id: 'client-123',
    full_name: 'Carlos Atleta',
    role: 'client',
    coach_id: 'coach-123',
    avatar_url: null,
    created_at: '2026-01-10T10:00:00Z',
    theme_preference: 'dark'
  },
  {
    id: 'client-456',
    full_name: 'Elena De Troya',
    role: 'client',
    coach_id: 'coach-123',
    avatar_url: null,
    created_at: '2026-02-15T10:00:00Z',
    theme_preference: 'dark'
  },
  {
    id: 'client-789',
    full_name: 'Alejandro Gómez',
    role: 'client',
    coach_id: 'coach-123',
    avatar_url: null,
    created_at: '2026-03-01T10:00:00Z',
    theme_preference: 'dark'
  }
];

const mockWorkoutLogs = [
  {
    id: 'log-1',
    client_id: 'client-123',
    routine_id: 'routine-1',
    day_id: 'day-1',
    logged_date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    completed: true,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString()
  },
  {
    id: 'log-2',
    client_id: 'client-123',
    routine_id: 'routine-1',
    day_id: 'day-2',
    logged_date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0],
    completed: true,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    id: 'log-3',
    client_id: 'client-456',
    routine_id: 'routine-1',
    day_id: 'day-1',
    logged_date: new Date(Date.now() - 20 * 86400000).toISOString().split('T')[0],
    completed: true,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString()
  }
];

const mockWeightLogs = [
  { id: 'w-1', client_id: 'client-123', weight: 78.5, date: '2026-10-01' },
  { id: 'w-2', client_id: 'client-123', weight: 78.2, date: '2026-10-08' },
  { id: 'w-3', client_id: 'client-123', weight: 77.9, date: '2026-10-15' },
  { id: 'w-4', client_id: 'client-123', weight: 77.6, date: '2026-10-22' },
  { id: 'w-5', client_id: 'client-123', weight: 77.3, date: '2026-11-01' },
  { id: 'w-6', client_id: 'client-123', weight: 77.0, date: '2026-11-10' }
];

const mockChatMessages = [
  {
    id: 'msg-1',
    sender_id: 'coach-123',
    receiver_id: 'client-123',
    content: '¡Hola Carlos! ¿Cómo sentiste las series de banca del lunes?',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    read: true
  },
  {
    id: 'msg-2',
    sender_id: 'client-123',
    receiver_id: 'coach-123',
    content: 'Muy bien coach, subí a 80kg y completé las 4 series con buena técnica.',
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    read: true
  },
  {
    id: 'msg-3',
    sender_id: 'coach-123',
    receiver_id: 'client-123',
    content: '¡Excelente progreso! Mantén ese peso el próximo lunes y busca 10 reps en la primera serie.',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
    read: true
  }
];

const mockActiveWorkout = {
  id: 'active-session-1',
  clientId: 'client-123',
  assignedRoutineId: 'assigned-1',
  routineId: 'routine-1',
  dayId: 'day-1',
  loggedDate: new Date().toISOString(),
  completed: false,
  sets: [
    {
      id: 'set-1',
      exerciseId: 'ex-1',
      exerciseName: 'Press de Banca con Barra',
      setNumber: 1,
      weightKg: 80,
      repsDone: 10,
      completedAt: new Date(Date.now() - 180000).toISOString()
    },
    {
      id: 'set-2',
      exerciseId: 'ex-1',
      exerciseName: 'Press de Banca con Barra',
      setNumber: 2,
      weightKg: 80,
      repsDone: 8,
      completedAt: new Date(Date.now() - 60000).toISOString()
    }
  ]
};

async function setupContext(browser, role, theme, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    colorScheme: theme
  });

  const distDir = path.resolve(projectRoot, 'dist/fitcoach/browser');
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

  // Intercept app files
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

  // Intercept Supabase API
  await context.route('https://btfafaujqwldptlfpmfb.supabase.co/**', (route) => {
    const url = route.request().url();

    if (url.includes('/rest/v1/profiles')) {
      if (role === 'coach') {
        if (url.includes('coach_id=eq.')) {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockClients) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCoachProfile) });
      } else {
        if (url.includes('id=eq.coach-123')) {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCoachProfile) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockClientProfile) });
      }
    }

    if (url.includes('/rest/v1/assigned_routines')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockAssignedRoutine) });
    }

    if (url.includes('/rest/v1/athlete_ranks')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockRank) });
    }

    if (url.includes('/rest/v1/workout_logs') || url.includes('/rest/v1/completed_days')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockWorkoutLogs) });
    }

    if (url.includes('/rest/v1/weight_logs') || url.includes('/rest/v1/weight_history')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockWeightLogs) });
    }

    if (url.includes('/rest/v1/messages') || url.includes('/rest/v1/chat_messages')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockChatMessages) });
    }

    if (url.includes('/rest/v1/invite_codes')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ code: 'COACH-2026', used_by: null, expires_at: '2026-12-31T23:59:59Z' }])
      });
    }

    if (url.includes('/rest/v1/routines')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([mockAssignedRoutine.routines])
      });
    }

    if (url.includes('/rpc/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: null, error: null }) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  // Setup localStorage before scripts execute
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

const screens = [
  // Auth
  { name: 'login', path: '/auth/login', role: null },
  { name: 'register-client', path: '/auth/register-client', role: null },
  { name: 'register-coach', path: '/auth/register-coach', role: null },
  // Client
  { name: 'client-dashboard', path: '/client/dashboard', role: 'client' },
  { name: 'today-workout', path: '/client/workout', role: 'client' },
  { name: 'client-progress', path: '/client/progress', role: 'client' },
  { name: 'client-chat', path: '/client/chat', role: 'client' },
  { name: 'client-profile', path: '/client/profile', role: 'client' },
  // Coach
  { name: 'coach-dashboard', path: '/coach/dashboard', role: 'coach' },
  { name: 'coach-clients', path: '/coach/clients', role: 'coach' },
];

const viewports = [
  { name: '375px', width: 375, height: 812, isMobile: true },
  { name: '768px', width: 768, height: 1024, isMobile: false },
  { name: '1280px', width: 1280, height: 800, isMobile: false },
];

const themes = ['dark', 'light'];

async function run() {
  console.log('--- Iniciando captura de línea base UX (Playwright) ---');
  const browser = await chromium.launch({ headless: true });
  let count = 0;

  for (const screen of screens) {
    for (const vp of viewports) {
      for (const theme of themes) {
        const filename = `${screen.name}-${vp.name}-${theme}.png`;
        const filePath = path.join(outputDir, filename);

        const context = await setupContext(browser, screen.role, theme, vp);
        const page = await context.newPage();

        try {
          await page.goto(`http://localhost${screen.path}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
          // Wait for animations and initial rendering
          await page.waitForTimeout(1000);

          if (theme === 'light') {
            await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
          }

          await page.screenshot({ path: filePath, fullPage: true });
          count++;
          console.log(`[${count}/${screens.length * viewports.length * themes.length}] Capturado: ${filename}`);
        } catch (err) {
          console.error(`Error capturando ${filename}:`, err.message);
        } finally {
          await context.close();
        }
      }
    }
  }

  await browser.close();
  console.log(`\nCaptura de línea base completada: ${count} capturas generadas en docs/ux-baseline/`);
}

run().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
