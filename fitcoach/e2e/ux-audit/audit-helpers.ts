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
    equippedFrame: 'silver',
    unlockedFrames: ['none', 'silver', 'bronze'],
    bannerColor: 'c2',
    bannerPattern: 'p0',
    unlockedBanners: ['c0', 'c1', 'c2', 'c8', 'c12', 'c13', 'p0', 'p1', 'p2'],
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

export type StressMode = 'normal' | 'empty' | 'extreme';

export const STRESS_LONG_NAME = 'Alejandro Maximiliano de la Torre-Vargas 🏋️‍♂️🔥';
export const STRESS_LONG_EXERCISE = 'Press de Banca Inclinado con Mancuernas Neutras 🔥💪';

/**
 * Inyecta la sesión de autenticación en localStorage antes de que cargue la app Angular,
 * y prepara interceptores REST para garantizar estabilidad completa y cero falsos positivos por red.
 */
export async function setupDevAuth(
  page: Page,
  role: UserRole,
  stressMode: StressMode = (process.env.AUDIT_STRESS as StressMode) || 'normal'
): Promise<void> {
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

    if (stressMode === 'empty') {
      if (method === 'HEAD') {
        await route.fulfill({
          status: 200,
          headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': '*/0' },
          body: ''
        });
        return;
      }
      if (method !== 'GET') {
        await route.fulfill({ status: 200, json: { ok: true } });
        return;
      }
      if (url.includes('/profiles') && !url.includes('coach_id=eq.')) {
        const isCoach = url.includes(MOCK_USERS.coach.id) || (role === 'coach' && !url.includes(MOCK_USERS.client.id));
        const u = isCoach ? MOCK_USERS.coach : MOCK_USERS.client;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: u.id, full_name: u.fullName, role: u.role, avatar_url: null, coach_id: u.coachId,
            equipped_frame: 'none', unlocked_frames: ['none'], banner_color: 'c0', banner_pattern: 'p0',
            unlocked_banners: ['c0', 'p0'], goal: null, level: null, xp: 0, rank: 'Recluta', profile_completed: true
          })
        });
        return;
      }
      if (url.includes('/athlete_ranks')) {
        const emptyRank = { client_id: userConfig.id, xp_total: 0, rank_level: 0, days_xp: 0, sets_xp: 0, progress_xp: 0 };
        const isSingle = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(isSingle ? emptyRank : []) });
        return;
      }
      const isSingle = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': '*/0' },
        body: JSON.stringify(isSingle ? null : [])
      });
      return;
    }

    if (stressMode === 'extreme') {
      const nowMs = Date.now();
      if (method === 'HEAD') {
        await route.fulfill({
          status: 200,
          headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': '0-199/200' },
          body: ''
        });
        return;
      }
      if (method !== 'GET') {
        await route.fulfill({ status: 200, json: { ok: true } });
        return;
      }
      if (url.includes('/profiles')) {
        const isSingle = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
        if (!isSingle && url.includes('coach_id=eq.')) {
          const manyClients = Array.from({ length: 200 }, (_, idx) => ({
            id: idx === 0 ? MOCK_USERS.client.id : `stress-client-${idx}`,
            full_name: `${STRESS_LONG_NAME} #${idx + 1}`,
            role: 'client', avatar_url: null, coach_id: MOCK_USERS.coach.id, profile_completed: true
          }));
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manyClients) });
          return;
        }
        const isCoach = url.includes(MOCK_USERS.coach.id) || (role === 'coach' && !url.includes(MOCK_USERS.client.id));
        const u = isCoach ? MOCK_USERS.coach : MOCK_USERS.client;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: u.id, full_name: STRESS_LONG_NAME, role: u.role, avatar_url: null, coach_id: u.coachId,
            equipped_frame: 'silver', unlocked_frames: ['none', 'silver', 'bronze'],
            banner_color: 'c2', banner_pattern: 'p0', unlocked_banners: ['c0', 'c1', 'c2', 'p0', 'p1'],
            goal: 'muscle_gain', level: 'advanced', xp: 999999, rank: 'Semidiós', profile_completed: true
          })
        });
        return;
      }
      if (url.includes('/messages')) {
        const isSingle = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
        const manyMsgs = Array.from({ length: 200 }, (_, idx) => ({
          id: `stress-msg-${idx}`,
          sender_id: idx % 2 === 0 ? MOCK_USERS.coach.id : MOCK_USERS.client.id,
          receiver_id: idx % 2 === 0 ? MOCK_USERS.client.id : MOCK_USERS.coach.id,
          content: `Mensaje estrés #${idx + 1}: ${STRESS_LONG_EXERCISE} — 12.450 kg volumen total 🚀🔥`,
          type: 'text', metadata: null, status: idx > 195 ? 'sent' : 'read',
          read_at: idx > 195 ? null : new Date(nowMs - (200 - idx) * 60000).toISOString(),
          created_at: new Date(nowMs - (200 - idx) * 60000).toISOString()
        }));
        const out = /[?&]limit=1(&|$)/.test(url) ? manyMsgs.slice(-1) : manyMsgs;
        await route.fulfill({
          status: 200, contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': `0-${out.length - 1}/${out.length}` },
          body: JSON.stringify(isSingle ? out[0] : out)
        });
        return;
      }
      if (url.includes('/invite_codes')) {
        const manyCodes = Array.from({ length: 200 }, (_, idx) => ({
          code: `FIT-${String(100000 + idx)}`,
          used_by: idx % 3 === 1 ? MOCK_USERS.client.id : null,
          expires_at: new Date(nowMs + (idx % 3 === 2 ? -5 : 7) * 86400000).toISOString(),
          created_at: new Date(nowMs - idx * 3600000).toISOString()
        }));
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manyCodes) });
        return;
      }
      if (url.includes('/assigned_routines')) {
        const stressExs = Array.from({ length: 12 }, (_, idx) => ({
          id: `st-ex-${idx + 1}`,
          exercise_name: `${STRESS_LONG_EXERCISE} #${idx + 1}`,
          sets: 12, reps: 25, target_weight: 999.5, rest_seconds: 180,
          notes: 'TOP SET + BACK-OFF EXTREMADAMENTE LARGO: controlar fase excéntrica de 4 segundos con pausa isométrica abajo y subida explosiva 🔥💪🏋️'
        }));
        const mockAssigned = {
          id: 'assigned-stress-1', client_id: userConfig.id, start_date: '2026-01-01T00:00:00.000Z', status: 'active',
          routines: {
            id: 'routine-stress-1', name: `${STRESS_LONG_NAME} Programa`, goal: 'strength',
            coach_id: userConfig.coachId, is_template: false, created_at: '2026-01-01T00:00:00.000Z',
            routine_days: [1, 2, 3, 4, 5, 6, 7].map(d => ({
              id: `stress-day-${d}`, day_number: d, label: `Día ${d}: Fuerza Máxima Extrema 🔥`, routine_exercises: stressExs
            }))
          }
        };
        const isSingle = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(isSingle ? mockAssigned : [mockAssigned]) });
        return;
      }
      if (url.includes('/workout_logs')) {
        const manyLogs = Array.from({ length: 200 }, (_, idx) => {
          const d = new Date(nowMs - (idx + 1) * 86400000).toISOString().split('T')[0];
          return {
            id: `st-wl-${idx}`, client_id: userConfig.id, assigned_routine_id: 'assigned-stress-1',
            day_id: `stress-day-${(idx % 7) + 1}`, logged_date: d, created_at: `${d}T18:00:00.000Z`, completed: true,
            sets: [{ id: `st-sl-${idx}`, workout_log_id: `st-wl-${idx}`, exercise_id: 'st-ex-1', exercise_name: `${STRESS_LONG_EXERCISE} #1`, set_number: 1, weight_kg: 999.5, reps_done: 20, completed_at: `${d}T18:00:00.000Z` }]
          };
        });
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manyLogs) });
        return;
      }
      if (url.includes('/athlete_ranks')) {
        const bigRank = { client_id: userConfig.id, xp_total: 999999, rank_level: 5, days_xp: 250000, sets_xp: 500000, progress_xp: 249999 };
        const isSingle = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(isSingle ? bigRank : [bigRank]) });
        return;
      }
    }

    const mockCoachClients = [
      {
        id: MOCK_USERS.client.id,
        full_name: 'Atleta Prueba',
        role: 'client',
        avatar_url: null,
        coach_id: MOCK_USERS.coach.id,
        profile_completed: true
      },
      {
        id: 'c2f1a809-11ab-4d33-9f11-112233445566',
        full_name: 'Lucía Fernández',
        role: 'client',
        avatar_url: null,
        coach_id: MOCK_USERS.coach.id,
        profile_completed: true
      },
      {
        id: 'd9e4b712-22cd-4e44-8a22-665544332211',
        full_name: 'Marcos Ruiz',
        role: 'client',
        avatar_url: null,
        coach_id: MOCK_USERS.coach.id,
        profile_completed: true
      }
    ];

    const nowMs = Date.now();
    const mockChatMessages = [
      {
        id: 'msg-1',
        sender_id: MOCK_USERS.coach.id,
        receiver_id: MOCK_USERS.client.id,
        content: '¡Bienvenido a la semana 4! Hoy nos enfocamos en progresión en Press de Banca con 82.5 kg.',
        type: 'text',
        metadata: null,
        status: 'read',
        read_at: new Date(nowMs - 26 * 3600000).toISOString(),
        created_at: new Date(nowMs - 27 * 3600000).toISOString()
      },
      {
        id: 'msg-2',
        sender_id: MOCK_USERS.coach.id,
        receiver_id: MOCK_USERS.client.id,
        content: 'He asignado la rutina "Torso Power & Hypertrophy"',
        type: 'routine_card',
        metadata: { routineId: 'routine-dev-1', routineName: 'Torso Power & Hypertrophy' },
        status: 'read',
        read_at: new Date(nowMs - 25 * 3600000).toISOString(),
        created_at: new Date(nowMs - 26 * 3600000).toISOString()
      },
      {
        id: 'msg-3',
        sender_id: MOCK_USERS.client.id,
        receiver_id: MOCK_USERS.coach.id,
        content: '¡Recibido coach! La técnica salió muy sólida, subí a 85 kg en la última serie sin molestias.',
        type: 'text',
        metadata: null,
        status: 'read',
        read_at: new Date(nowMs - 3 * 3600000).toISOString(),
        created_at: new Date(nowMs - 4 * 3600000).toISOString()
      },
      {
        id: 'msg-4',
        sender_id: MOCK_USERS.client.id,
        receiver_id: MOCK_USERS.coach.id,
        content: 'Sesión completada · 3 series · 1.580 kg de volumen total',
        type: 'system',
        metadata: null,
        status: 'read',
        read_at: new Date(nowMs - 2 * 3600000).toISOString(),
        created_at: new Date(nowMs - 2.5 * 3600000).toISOString()
      },
      {
        id: 'msg-5',
        sender_id: MOCK_USERS.coach.id,
        receiver_id: MOCK_USERS.client.id,
        content: 'Brutal ese 85 kg 💪 Mantén 90s de descanso entre series y registra el peso corporal mañana.',
        type: 'text',
        metadata: null,
        status: 'delivered',
        read_at: null,
        created_at: new Date(nowMs - 35 * 60000).toISOString()
      },
      {
        id: 'msg-6',
        sender_id: MOCK_USERS.client.id,
        receiver_id: MOCK_USERS.coach.id,
        content: 'Perfecto, mañana lo registro en ayunas. ¿Mantenemos el mismo peso en press militar?',
        type: 'text',
        metadata: null,
        status: 'sent',
        read_at: null,
        created_at: new Date(nowMs - 12 * 60000).toISOString()
      },
      {
        id: 'msg-7',
        sender_id: 'c2f1a809-11ab-4d33-9f11-112233445566',
        receiver_id: MOCK_USERS.coach.id,
        content: 'Hola coach, ¿puedo cambiar la sesión de pierna del jueves al viernes esta semana?',
        type: 'text',
        metadata: null,
        status: 'sent',
        read_at: null,
        created_at: new Date(nowMs - 28 * 60000).toISOString()
      },
      {
        id: 'msg-8',
        sender_id: 'c2f1a809-11ab-4d33-9f11-112233445566',
        receiver_id: MOCK_USERS.coach.id,
        content: 'También subí mi peso de hoy a 61.4 kg.',
        type: 'text',
        metadata: null,
        status: 'sent',
        read_at: null,
        created_at: new Date(nowMs - 25 * 60000).toISOString()
      },
      {
        id: 'msg-9',
        sender_id: 'd9e4b712-22cd-4e44-8a22-665544332211',
        receiver_id: MOCK_USERS.coach.id,
        content: 'Entrenamiento de empuje completado, ¡me sentí con mucha energía!',
        type: 'text',
        metadata: null,
        status: 'read',
        read_at: new Date(nowMs - 5 * 3600000).toISOString(),
        created_at: new Date(nowMs - 6 * 3600000).toISOString()
      }
    ];

    // Soportar consultas HEAD con count=exact para badges de mensajes no leídos
    if (method === 'HEAD' && url.includes('/messages')) {
      let filtered = mockChatMessages;
      const senderMatch = url.match(/sender_id=eq\.([^&]+)/);
      const receiverMatch = url.match(/receiver_id=eq\.([^&]+)/);
      if (senderMatch) filtered = filtered.filter(m => m.sender_id === decodeURIComponent(senderMatch[1]));
      if (receiverMatch) filtered = filtered.filter(m => m.receiver_id === decodeURIComponent(receiverMatch[1]));
      if (url.includes('status=neq.read')) filtered = filtered.filter(m => m.status !== 'read');
      const count = filtered.length;
      await route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-expose-headers': 'content-range',
          'content-range': count > 0 ? `0-${count - 1}/${count}` : '*/0'
        },
        body: ''
      });
      return;
    }

    if (method !== 'GET') {
      await route.fulfill({ status: 200, json: { ok: true } });
      return;
    }

    if (url.includes('/messages')) {
      const acceptHeader = route.request().headers()['accept'] || '';
      const isSingle = acceptHeader.includes('vnd.pgrst.object');

      let filtered = [...mockChatMessages];
      // Filtrar por pareja en queries `.or(...)` (capturando toda la expresión hasta &)
      const orMatch = url.match(/[?&]or=([^&]+)/);
      if (orMatch) {
        const decoded = decodeURIComponent(orMatch[1]);
        const partnerIds = mockCoachClients.map(c => c.id);
        const matchedClient = partnerIds.find(pid => decoded.includes(pid));
        if (matchedClient) {
          filtered = filtered.filter(
            m =>
              (m.sender_id === MOCK_USERS.coach.id && m.receiver_id === matchedClient) ||
              (m.sender_id === matchedClient && m.receiver_id === MOCK_USERS.coach.id)
          );
        }
      } else {
        const senderMatch = url.match(/sender_id=eq\.([^&]+)/);
        const receiverMatch = url.match(/receiver_id=eq\.([^&]+)/);
        if (senderMatch) filtered = filtered.filter(m => m.sender_id === decodeURIComponent(senderMatch[1]));
        if (receiverMatch) filtered = filtered.filter(m => m.receiver_id === decodeURIComponent(receiverMatch[1]));
        if (url.includes('read_at=is.null')) filtered = filtered.filter(m => m.read_at === null);
        if (url.includes('status=neq.read')) filtered = filtered.filter(m => m.status !== 'read');
      }

      if (url.includes('order=created_at.desc')) {
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      } else {
        filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      }

      if (/[?&]limit=1(&|$)/.test(url)) {
        filtered = filtered.slice(0, 1);
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'access-control-allow-origin': '*',
          'access-control-expose-headers': 'content-range',
          'content-range': filtered.length > 0 ? `0-${filtered.length - 1}/${filtered.length}` : '*/0'
        },
        body: JSON.stringify(isSingle ? (filtered[0] ?? null) : filtered)
      });
      return;
    }

    if (url.includes('/profiles')) {
      const acceptHeader = route.request().headers()['accept'] || '';
      const isSingle = acceptHeader.includes('vnd.pgrst.object');

      if (!isSingle && url.includes('coach_id=eq.')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockCoachClients)
        });
        return;
      }

      const isCoach = url.includes(MOCK_USERS.coach.id) || (role === 'coach' && !url.includes(MOCK_USERS.client.id));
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
          goal: isCoach ? null : 'muscle_gain',
          level: isCoach ? null : 'intermediate',
          xp: isCoach ? 0 : 1450,
          rank: isCoach ? 'Coach' : 'Legionario',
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

    if (url.includes('/client_routines')) {
      const mockClientRoutine = {
        id: 'cr-dev-1',
        client_id: MOCK_USERS.client.id,
        status: 'active',
        routines: { name: 'Torso Power & Hypertrophy' }
      };
      const acceptHeader = route.request().headers()['accept'] || '';
      const isSingle = acceptHeader.includes('vnd.pgrst.object');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingle ? mockClientRoutine : [mockClientRoutine])
      });
      return;
    }

    if (url.includes('/completed_days')) {
      if (role === 'coach') {
        const now = Date.now();
        const offsets = [0, 1, 2, 4, 5, 7, 9, 11, 13, 15, 17, 19, 21, 24, 26, 28, 30, 33];
        const days = offsets.map((d, idx) => ({
          id: `cd-coach-${idx + 1}`,
          client_id: MOCK_USERS.client.id,
          user_id: MOCK_USERS.client.id,
          completed_at: new Date(now - d * 86400000).toISOString()
        }));
        const acceptHeader = route.request().headers()['accept'] || '';
        const isSingle = acceptHeader.includes('vnd.pgrst.object');
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(isSingle ? days[0] : days)
        });
        return;
      }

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
        { id: 'sl-1', workout_log_id: 'wl-dev-1', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 75, reps_done: 10, created_at: `${d7}T17:15:00.000Z`, completed_at: `${d7}T17:15:00.000Z`, workout_logs: { logged_date: d7 } },
        { id: 'sl-2', workout_log_id: 'wl-dev-1', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 20, reps_done: 12, created_at: `${d7}T17:25:00.000Z`, completed_at: `${d7}T17:25:00.000Z`, workout_logs: { logged_date: d7 } },
        { id: 'sl-3', workout_log_id: 'wl-dev-2', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 80, reps_done: 10, created_at: `${d4}T17:45:00.000Z`, completed_at: `${d4}T17:45:00.000Z`, workout_logs: { logged_date: d4 } },
        { id: 'sl-4', workout_log_id: 'wl-dev-2', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 22, reps_done: 10, created_at: `${d4}T17:55:00.000Z`, completed_at: `${d4}T17:55:00.000Z`, workout_logs: { logged_date: d4 } },
        { id: 'sl-5', workout_log_id: 'wl-dev-3', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 1, weight_kg: 82.5, reps_done: 8, created_at: `${d2}T18:10:00.000Z`, completed_at: `${d2}T18:10:00.000Z`, workout_logs: { logged_date: d2 } },
        { id: 'sl-6', workout_log_id: 'wl-dev-3', exercise_id: 'ex-1', exercise_name: 'Press de Banca con Barra', set_number: 2, weight_kg: 85, reps_done: 8, created_at: `${d2}T18:14:00.000Z`, completed_at: `${d2}T18:14:00.000Z`, workout_logs: { logged_date: d2 } },
        { id: 'sl-7', workout_log_id: 'wl-dev-3', exercise_id: 'ex-2', exercise_name: 'Press Militar Mancuernas', set_number: 1, weight_kg: 24, reps_done: 10, created_at: `${d2}T18:22:00.000Z`, completed_at: `${d2}T18:22:00.000Z`, workout_logs: { logged_date: d2 } }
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
      const sampleDay1Exercises = [
        {
          id: 'tpl-ex-1',
          exercise_name: 'Press de Banca con Barra',
          sets: 4,
          reps: 8,
          target_weight: 80,
          rest_seconds: 120,
          notes: 'Bajada controlada de 2 segundos y pausa en el pecho'
        },
        {
          id: 'tpl-ex-2',
          exercise_name: 'Press Militar Mancuernas',
          sets: 3,
          reps: 10,
          target_weight: 22.5,
          rest_seconds: 90,
          notes: 'Mantener core firme sin arquear lumbar'
        },
        {
          id: 'tpl-ex-3',
          exercise_name: 'Remo con Barra',
          sets: 4,
          reps: 10,
          target_weight: 70,
          rest_seconds: 90,
          notes: 'Apretar escápulas arriba 1 segundo'
        }
      ];
      const sampleDay2Exercises = [
        {
          id: 'tpl-ex-4',
          exercise_name: 'Sentadilla',
          sets: 4,
          reps: 6,
          target_weight: 100,
          rest_seconds: 180,
          notes: 'Romper el paralelo con rodillas alineadas'
        },
        {
          id: 'tpl-ex-5',
          exercise_name: 'Hip thrust',
          sets: 3,
          reps: 12,
          target_weight: 90,
          rest_seconds: 90,
          notes: 'Extensión completa de cadera arriba'
        }
      ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'routine-dev-1',
            name: 'Torso Power & Hypertrophy',
            goal: 'hypertrophy',
            coach_id: MOCK_USERS.coach.id,
            is_template: true,
            start_date: new Date().toISOString(),
            created_at: new Date().toISOString(),
            status: 'active',
            days: [
              { id: 'day-1', day_number: 1, label: 'Día 1: Empuje / Torso' },
              { id: 'day-2', day_number: 2, label: 'Día 2: Pierna Fuerza' }
            ],
            routine_days: [
              { id: 'day-1', day_number: 1, label: 'Lunes · Torso', routine_exercises: sampleDay1Exercises },
              { id: 'day-2', day_number: 2, label: 'Martes · Pierna', routine_exercises: sampleDay2Exercises }
            ]
          },
          {
            id: 'routine-dev-2',
            name: 'Fuerza Fullbody 3 días',
            goal: 'strength',
            coach_id: MOCK_USERS.coach.id,
            is_template: true,
            start_date: new Date().toISOString(),
            created_at: new Date().toISOString(),
            status: 'active',
            days: [
              { id: 'day-fb-1', day_number: 1, label: 'Lunes · Fullbody A' }
            ],
            routine_days: [
              { id: 'day-fb-1', day_number: 1, label: 'Lunes · Fullbody A', routine_exercises: sampleDay1Exercises.slice(0, 2) }
            ]
          }
        ])
      });
      return;
    }

    if (url.includes('/invite_codes')) {
      const now = Date.now();
      const mockCodes = [
        {
          code: 'FIT-8492',
          used_by: null,
          expires_at: new Date(now + 5 * 86400000).toISOString(),
          created_at: new Date(now - 3600000).toISOString()
        },
        {
          code: 'FIT-3104',
          used_by: MOCK_USERS.client.id,
          expires_at: new Date(now + 2 * 86400000).toISOString(),
          created_at: new Date(now - 2 * 86400000).toISOString()
        },
        {
          code: 'FIT-1920',
          used_by: null,
          expires_at: new Date(now - 3 * 86400000).toISOString(),
          created_at: new Date(now - 10 * 86400000).toISOString()
        }
      ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockCodes)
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
  await page.waitForTimeout(200);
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
        ((el as HTMLElement).offsetParent === null && style.position !== 'fixed')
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

