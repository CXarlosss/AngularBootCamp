import { SectionDefinition } from './types';

/**
 * Inventario de secciones derivado de app.routes.ts y la jerarquía de producto comercial.
 * Orden estricto según la Fase 1:
 *  0. Primitivas y tokens
 *  1. App shell y navegación
 *  2. Auth y onboarding
 *  3. Entreno de hoy y quick-log (pantalla crítica)
 *  4. Home/dashboard del cliente
 *  5. Progreso (gráficos, medidas, fotos)
 *  6. Chat y bandeja del coach
 *  7. Gamificación (rangos, medallas, XP)
 *  8. Coach: lista de clientes y detalle de cliente
 *  9. Constructor de rutinas
 * 10. Invitaciones, perfil y ajustes
 */
export const AUDIT_SECTIONS: Record<string, SectionDefinition> = {
  '0-primitives': {
    id: '0-primitives',
    index: 0,
    slug: '0-primitives',
    title: '0. Primitivas y tokens',
    description: 'Botones, inputs, cards, modales/bottom sheets, toasts, skeletons, empty-states, badges, tabs',
    routes: [
      {
        name: 'primitives-controls',
        path: '/auth/login',
        role: 'public',
        waitForSelector: 'button[type="submit"]',
        notes: 'Inputs, labels, botones primarios, focus rings, badges de formulario'
      },
      {
        name: 'primitives-gamification-cards',
        path: '/client/dev/streak',
        role: 'client',
        waitForSelector: '.streak-wrapper, .streak-card, [class*="streak"]',
        notes: 'Cards, glass panels, contadores, estados de racha y animaciones'
      }
    ]
  },
  '1-shell': {
    id: '1-shell',
    index: 1,
    slug: '1-shell',
    title: '1. App shell y navegación',
    description: 'Cabecera, bottom nav móvil, sidebar escritorio, estado offline, aviso PWA',
    routes: [
      {
        name: 'client-shell',
        path: '/client/dashboard',
        role: 'client',
        waitForSelector: '.app-layout, .bottom-nav, .sidebar',
        notes: 'Sidebar desktop, bottom nav móvil, safe area insets y skip link'
      },
      {
        name: 'coach-shell',
        path: '/coach/dashboard',
        role: 'coach',
        waitForSelector: '.dash-layout, .sidebar',
        notes: 'Sidebar coach, cabecera y responsive en viewports estrechos'
      },
      {
        name: 'offline-fallback',
        path: '/offline',
        role: 'public',
        waitForSelector: '.offline-fallback, button',
        notes: 'Pantalla de fallback offline y aviso de conectividad PWA'
      }
    ]
  },
  '2-auth': {
    id: '2-auth',
    index: 2,
    slug: '2-auth',
    title: '2. Auth y onboarding',
    description: 'Login, registro general, onboarding coach y registro cliente con código',
    routes: [
      {
        name: 'auth-login',
        path: '/auth/login',
        role: 'public',
        waitForSelector: 'form, button[type="submit"]',
        notes: 'Inicio de sesión con validación y teclado virtual'
      },
      {
        name: 'auth-register',
        path: '/register',
        role: 'public',
        waitForSelector: '.register-card, form, button',
        notes: 'Selección de rol o registro general'
      },
      {
        name: 'auth-register-coach',
        path: '/auth/register-coach',
        role: 'public',
        waitForSelector: 'form, button',
        notes: 'Onboarding y registro de entrenador'
      },
      {
        name: 'auth-register-client',
        path: '/auth/register-client',
        role: 'public',
        waitForSelector: 'form, button',
        notes: 'Registro de atleta con código de invitación del coach'
      }
    ]
  },
  '3-today-workout': {
    id: '3-today-workout',
    index: 3,
    slug: '3-today-workout',
    title: '3. Entreno de hoy y quick-log',
    description: 'Pantalla crítica de entrenamiento: quick buttons, inputs de peso/reps, temporizador y undo',
    routes: [
      {
        name: 'today-workout-screen',
        path: '/client/workout',
        role: 'client',
        waitForSelector: '.exercise-card, .workout-header',
        notes: 'Registro de series, zona del pulgar, tabular-nums en pesos y cronómetro'
      }
    ]
  },
  '4-client-dashboard': {
    id: '4-client-dashboard',
    index: 4,
    slug: '4-client-dashboard',
    title: '4. Home/dashboard del cliente',
    description: 'Resumen de racha, estadísticas rápidas, actividad reciente y próximo objetivo',
    routes: [
      {
        name: 'client-dashboard-screen',
        path: '/client/dashboard',
        role: 'client',
        waitForSelector: '.dashboard-content, .streak-card, .stat-card, main',
        notes: 'Jerarquía visual, densidad de widgets, accesibilidad en métricas'
      }
    ]
  },
  '5-progress': {
    id: '5-progress',
    index: 5,
    slug: '5-progress',
    title: '5. Progreso y métricas',
    description: 'Gráficos Chart.js, historial de entrenamientos, peso corporal y medidas',
    routes: [
      {
        name: 'progress-analytics',
        path: '/client/progress',
        role: 'client',
        waitForSelector: 'canvas, .chart-container, .metrics-grid, main',
        notes: 'Visualización de gráficos en 320px, leyendas y accesibilidad'
      },
      {
        name: 'progress-history',
        path: '/client/history',
        role: 'client',
        waitForSelector: '.history-list, .history-card, main',
        notes: 'Historial de sesiones pasadas con lista responsiva'
      }
    ]
  },
  '6-chat': {
    id: '6-chat',
    index: 6,
    slug: '6-chat',
    title: '6. Chat y bandeja del coach',
    description: 'Chat atleta-coach en tiempo real, burbujas de mensaje, input y bandeja',
    routes: [
      {
        name: 'client-chat-window',
        path: '/client/chat',
        role: 'client',
        waitForSelector: '.chat-container, .message-input, .chat-window, main',
        notes: 'Comportamiento de teclado móvil y scroll al último mensaje'
      },
      {
        name: 'coach-inbox-screen',
        path: '/coach/inbox',
        role: 'coach',
        waitForSelector: '.inbox-container, .conversation-list, main',
        notes: 'Bandeja de mensajes de clientes del coach'
      }
    ]
  },
  '7-gamification': {
    id: '7-gamification',
    index: 7,
    slug: '7-gamification',
    title: '7. Gamificación',
    description: 'Rangos atléticos, medallas, barras de XP, celebraciones, racha semanal y misiones',
    routes: [
      {
        name: 'client-rank-screen',
        path: '/client/rank',
        role: 'client',
        waitForSelector: '.rank-page, .rank-hero, .ladder, main',
        notes: 'Niveles, divisiones, escalera de rangos, barras de XP y contraste en ambos temas'
      },
      {
        name: 'client-streak-screen',
        path: '/client/dev/streak',
        role: 'client',
        waitForSelector: '.streak-widget, main',
        notes: 'Racha semanal, hitos, freezes y controles de estado en ambos temas'
      }
    ]
  },
  '8-coach-clients': {
    id: '8-coach-clients',
    index: 8,
    slug: '8-coach-clients',
    title: '8. Coach: lista y detalle de cliente',
    description: 'Listado de atletas supervisados, métricas, alertas de inactividad y ficha de detalle',
    routes: [
      {
        name: 'coach-clients-list',
        path: '/coach/clients',
        role: 'coach',
        waitForSelector: '.clients-grid, .client-card, main',
        notes: 'Transformación de tabla/grid a tarjetas táctiles en móvil'
      },
      {
        name: 'coach-client-detail',
        path: '/coach/clients/5a5d88c9-27e6-4ba3-ae28-b0384c7d8f7b',
        role: 'coach',
        waitForSelector: '.client-detail, .tabs, main',
        notes: 'Ficha de atleta, tabs de rutinas/progreso/notas'
      }
    ]
  },
  '9-routine-builder': {
    id: '9-routine-builder',
    index: 9,
    slug: '9-routine-builder',
    title: '9. Constructor de rutinas',
    description: 'Diseño de programas de entrenamiento, días, ejercicios, series y descanso',
    routes: [
      {
        name: 'routine-builder-editor',
        path: '/coach/routine-builder',
        role: 'coach',
        waitForSelector: '.routine-builder, .day-block, button, main',
        notes: 'Modo acordeón/tarjeta en móvil y alta densidad en escritorio'
      }
    ]
  },
  '10-settings': {
    id: '10-settings',
    index: 10,
    slug: '10-settings',
    title: '10. Invitaciones, perfil y ajustes',
    description: 'Gestor de códigos de invitación, selector de marcos de avatar, banners y perfil',
    routes: [
      {
        name: 'coach-invite-codes',
        path: '/coach/invite-codes',
        role: 'coach',
        waitForSelector: '.invite-codes-container, button, main',
        notes: 'Generación de códigos de invitación y copiado al portapapeles'
      },
      {
        name: 'client-profile-edit',
        path: '/client/profile',
        role: 'client',
        waitForSelector: '.profile-container, form, button, main',
        notes: 'Edición de datos del perfil y avatar'
      },
      {
        name: 'client-frame-selector',
        path: '/client/profile/frames',
        role: 'client',
        waitForSelector: '.frame-grid, .frame-option, main',
        notes: 'Selector de marcos cosméticos desbloqueados'
      },
      {
        name: 'client-banner-selector',
        path: '/client/profile/banner',
        role: 'client',
        waitForSelector: '.banner-grid, .banner-option, main',
        notes: 'Personalización de colores y patrones de cabecera'
      }
    ]
  }
};

/**
 * Normaliza nombres de sección pasados por CLI:
 * ej. '0', 'primitives', '0-primitives', 'shell', '1', etc.
 */
export function resolveSectionId(input: string | undefined): string | null {
  if (!input) return null;
  const clean = input.trim().toLowerCase();
  if (AUDIT_SECTIONS[clean]) return clean;

  for (const [key, section] of Object.entries(AUDIT_SECTIONS)) {
    if (key === clean || section.slug === clean) return key;
    if (section.index.toString() === clean) return key;
    if (key.endsWith(`-${clean}`) || section.slug.includes(clean)) return key;
  }
  return null;
}

