# Resumen Ejecutivo Global — Rediseño UX/UI Comercial FitCoach (11/11)

> **Rama de integración:** `ux/integration` (construida en orden desde `main` `107d47b` a través de las 11 secciones + rediseño Opción A de `TodayWorkout`)  
> **Fecha de cierre:** 2026-11-27  
> **Estado del arnés automatizado:** 🟢 **528 / 528 PASS** en modo estricto (`--strict`) + **96 / 96 PASS** en suite de estrés (`empty` y `extreme`)  
> **Estado de validación manual en dispositivo físico:** ⏳ **Pendiente** (ver [Sección 8 — Checklist Manual](#8-checklist-de-validación-manual-pendiente))

---

## 1. Resultados Consolidados de las 11 Secciones (Antes vs. Después)

Todas las mediciones proceden de los artefactos reales `docs/ux-audit/<sección>/{antes,despues}-audit-results.json` tras ejecutar la integración global `npm run ux:audit -- --phase=despues --strict` en `ux/integration`.

| Nº | Sección | Rama Git (Commit) | Comb. | PASS Antes | PASS Después | Overflow Antes→Desp | Touch `<24px` Antes→Desp | Touch `<44px` Antes→Desp | axe Critical Antes→Desp | axe Serious Antes→Desp |
|:---:|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **0** | Primitivas y tokens | `ux/0-primitives` (`c4d4b2e`) | 44 | 22/44 | **44/44** | 0 → **0** | 0 → **0** | 103 → **0** | 0 → **0** | 22 → **0** |
| **1** | App shell y navegación | `ux/1-shell` (`543dbbc`) | 66 | 44/66 | **66/66** | 0 → **0** | 0 → **0** | 92 → **0** | 0 → **0** | 22 → **0** |
| **2** | Auth y onboarding | `ux/2-auth` (`27ca7bd`) | 88 | 48/88 | **88/88** | 0 → **0** | 42 → **0** | 2 → **0** | 0 → **0** | 0 → **0** |
| **3** | Entreno de hoy y quick-log | `ux/3-today-workout` (`10dd924`) + `ux/3-today-workout-layout` (`24fa5bb`) | 22 | 2/22 | **22/22** | 0 → **0** | 43 → **0** | 131 → **0** | 0 → **0** | 0 → **0** |
| **4** | Home / dashboard del cliente | `ux/4-client-dashboard` (`fe879f0`) | 22 | 11/22 | **22/22** | 0 → **0** | 0 → **0** | 91 → **0** | 0 → **0** | 11 → **0** |
| **5** | Progreso y métricas | `ux/5-progress` (`eb26fda`) | 44 | 39/44 | **44/44** | 0 → **0** | 0 → **0** | 36 → **0** | 0 → **0** | 5 → **0** |
| **6** | Chat y bandeja del coach | `ux/6-chat` (`766c1c0`) | 44 | 13/44 | **44/44** | 0 → **0** | 0 → **0** | 0 → **0** | 0 → **0** | 31 → **0** |
| **7** | Gamificación | `ux/7-gamification` (`820f916`) | 44 | 22/44 | **44/44** | 0 → **0** | 0 → **0** | 14 → **0** | 0 → **0** | 22 → **0** |
| **8** | Coach: lista y detalle de cliente | `ux/8-coach-clients` (`a886244`) | 44 | 34/44 | **44/44** | 0 → **0** | 0 → **0** | 14 → **0** | 0 → **0** | 10 → **0** |
| **9** | Constructor de rutinas | `ux/9-routine-builder` (`89c27a8`) | 22 | 0/22 | **22/22** | 0 → **0** | 114 → **0** | 238 → **0** | 22 → **0** | 30 → **0** |
| **10** | Invitaciones, perfil y ajustes | `ux/10-settings` (`5dbbc45`) | 88 | 24/88 | **88/88** | 0 → **0** | 242 → **0** | 364 → **0** | 44 → **0** | 32 → **0** |
| **TOTAL** | **11 secciones (24 rutas)** | **`ux/integration`** | **528** | **259/528 (49.1%)** | **528/528 (100%)** | **0 → 0** | **441 → 0 (-100%)** | **1.085 → 0 (-100%)** | **66 → 0 (-100%)** | **185 → 0 (-100%)** |

- **Commit verificado `ux/8-coach-clients`:** `a886244680edb66f29cb0909a351acb78776e77c` (`feat(ux): section 8 coach clients list and detail overhaul`), registrado también en [PROGRESS.md](PROGRESS.md).

---

## 2. Auditoría del Arnés y Suite de Estrés

### 2.1 Revisión del Arnés ([HARNESS-REVIEW.md](HARNESS-REVIEW.md))
- **0 reglas `axe-core` desactivadas** dentro de los tags normativos `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`.
- **Dos huecos detectados y corregidos durante el cierre global:**
  1. `checkTouchTargets` excluía elementos con `offsetParent === null`, lo que omitía nodos `position: fixed` (`.bottom-nav`, banners flotantes). Corregido a `el.offsetParent === null && style.position !== 'fixed'`.
  2. Los escenarios `text-200` y `reduced-motion` en `audit.spec.ts` no lanzaban aserciones `expect` bajo `--strict`. Endurecido para fallar en CI ante cualquier regresión.

### 2.2 Resultados de Fixtures de Estrés (`npm run ux:audit -- --stress --strict`)
Ejecutado sobre las 24 rutas de las 11 secciones en `320×568` y `1280×800` bajo dos modos extremos (`docs/ux-audit/stress-audit-results.json`):
- **`empty` (`0` elementos):** sin rutinas, sin historial, sin mensajes, 0 clientes, 0 códigos de invitación, `0 XP`.
- **`extreme` (`200` elementos + texto extremo):** nombres de 40+ caracteres con emojis Unicode (`Alejandro Maximiliano de la Torre-Vargas 🏋️‍♂️🔥`), ejercicios largos, `999.999 XP`, `999.5 kg`, 200 clientes, 200 mensajes, 200 sesiones, 200 códigos de invitación.
- **Resultado:** **96 / 96 PASS** (`0` overflow, `0` touch `<24px`, `0` touch `<44px`, `0` axe critical/serious).
- **5 defectos reales descubiertos y corregidos gracias a la suite de estrés:**
  1. `aria-valuenow="NaN"` en barras de progreso de XP con `0 XP` (`rank-card.component.ts`, `rank-page.component.ts`, `profile-edit.component.ts`) → añadido helper `safePct()`.
  2. `aria-prohibited-attr` en `.rc-progress` de `client-dashboard.component.ts` → añadido `role="progressbar"` + `aria-valuemin/max/now`.
  3. `scrollable-region-focusable` en `.messages-area` de `chat-window.component.ts` cuando el hilo supera 200 mensajes → añadido `tabindex="0"`.
  4. Contraste AA insuficiente en `.day-chip.done` (`opacity: 0.72`) en `client-dashboard.component.css` → eliminada opacidad y usado contraste semántico.
  5. Fondo activo detrás del modal de celebración (`UnlockCelebrationComponent`) en `client-layout.component.ts` → añadido `[inert]` y `[attr.aria-hidden]` en sidebar/main/bottom-nav y acotada transición de `.sidebar-link` a `transform`.

---

## 3. Verificación de Alcance Git y Exclusión de `/client/dev/*`

### 3.1 Diff de Rutas Protegidas (`git diff --name-only main...<rama>`)
| Ruta protegida | Estado en las 11 ramas `ux/*` | Detalle |
|---|---|---|
| `src/app/state/**` | ✅ **0 archivos modificados** | Ningún store `@ngrx/signals` alterado. |
| `supabase/**` | ✅ **0 archivos modificados** | Ninguna migración, función RPC ni política RLS alterada. |
| `src/app/core/**` | ⚠️ **1 excepción puramente visual** | `fitcoach/src/app/core/components/notification-bell/notification-bell.component.ts` (modificado en `ux/1-shell` para objetivo táctil `44×44px` y contraste AA en la cabecera del shell; sin cambios de lógica, servicios, auth ni guards). |

### 3.2 Exclusión de `/client/dev/*` en Build de Producción
- En `src/app/features/client/client.routes.ts`, la ruta `dev/streak` queda condicionada mediante `...(typeof ngDevMode === 'undefined' || ngDevMode ? [...] : [])`.
- **Verificación sobre `dist/fitcoach/browser/*.js` (production build):** **0 coincidencias** para `streak-widget-demo|dev/streak` (eliminada por *tree-shaking* de esbuild en producción; sigue accesible en `nx serve:development` para el arnés de pruebas).

---

## 4. Bundle Inicial y Carga Dinámica de Firebase ([BUNDLE-REPORT.md](BUNDLE-REPORT.md))

Medido con `npx nx build --stats-json` (producción) sobre `main` (`107d47b`) y `ux/integration`:

| Métrica de Build de Producción | Antes (`main` `107d47b`) | Después (`ux/integration`) | Delta |
|---|---:|---:|---:|
| **Bundle inicial (Raw)** | `552.17 kB` | `557.05 kB` | `+4.88 kB` (`+0.88%`) |
| **Bundle inicial (Transfer estimado)** | `145.32 kB` | `145.33 kB` | `+0.01 kB` (`+0.01%`) |
| **CSS global `styles-*.css` (Raw / Transfer)** | `36.53 kB` / `6.83 kB` | `39.84 kB` / `7.40 kB` | `+3.31 kB` / `+0.57 kB` |
| **`client-dashboard-component` (Raw / Transfer)** | `82.52 kB` / `20.67 kB` | **`34.26 kB` / `7.86 kB`** | **`-48.26 kB` (`-58.5%`) / `-12.81 kB` (`-62.0%`)** |
| **Firebase dentro de `client-dashboard-component`** | `48.71 kB` (estático) | **`0.00 kB`** (`import()` dinámico bajo demanda) | **`-48.71 kB` (`-100%`)** |
| **`banner-selector.component.scss`** | `15.68 kB` (warning) | `< 10.00 kB` (OK) | **Reducción > 5.68 kB** |
| **Errores de compilación / presupuestos bloqueantes** | `0` | `0` | Sin regresiones |

> El análisis completo de `dist/fitcoach/stats.json` (top 10 módulos del bundle inicial y desglose de chunks lazy de `firebase/app` y `firebase/messaging` en `FcmService`) está documentado en [BUNDLE-REPORT.md](BUNDLE-REPORT.md).

---

## 5. Lighthouse Móvil (Mediana de 5 Pasadas — CLS $\le 0.1$, A11y y Perf) ([CLS-REPORT.md](CLS-REPORT.md))

Medido con **Lighthouse 13.6.0** en preset móvil sobre el build de producción servido en estático (`127.0.0.1`), **mediana de 5 pasadas por ruta y por rama** (`main` vs `ux/integration`), verificando `finalPathConsistent: true` en todas las pasadas ([cls-lighthouse-main.json](cls-lighthouse-main.json), [cls-lighthouse-integration.json](cls-lighthouse-integration.json)).

| Ruta Principal | Mediana Perf Antes→Desp | Mediana A11y Antes→Desp | Mediana CLS Antes→Desp | Máx CLS Antes→Desp | Gate CLS $\le 0.1$ |
|---|:---:|:---:|:---:|:---:|:---:|
| `/auth/login` | `100` → **`100`** | `98` → **`100`** | `0.0000` → **`0.0000`** | `0.0000` → `0.0000` | 🟢 PASS |
| `/client/dashboard` | `90` → **`98`** | `96` → **`100`** | `0.0000` → **`0.0000`** | `0.1866` → **`0.0000`** | 🟢 PASS |
| `/client/workout` | `92` → **`99`** | `95` → **`100`** | `0.1462` → **`0.0000`** | `0.1462` → **`0.0000`** | 🟢 PASS |
| `/client/progress` | `91` → **`96`** | `96` → **`100`** | `0.0000` → **`0.0000`** | `0.0000` → `0.0000` | 🟢 PASS |
| `/client/chat` | `96` → **`99`** | `96` → **`100`** | `0.0000` → **`0.0000`** | `0.0000` → `0.0000` | 🟢 PASS |
| `/client/rank` | `95` → **`99`** | `95` → **`100`** | `0.0000` → **`0.0000`** | `0.0000` → `0.0000` | 🟢 PASS |
| `/client/profile` | `89` → **`98`** | `96` → **`100`** | `0.1513` → **`0.0006`** | `0.1513` → **`0.0006`** | 🟢 PASS |
| `/coach/clients` | `99` → **`100`** | `95` → **`100`** | `0.0000` → **`0.0000`** | `0.0000` → `0.0000` | 🟢 PASS |
| `/coach/routine-builder` | `99` → `98` | `91` → **`100`** | `0.0000` → **`0.0000`** | `0.0000` → **`0.0000`** | 🟢 PASS |

> **Gate CLS:** 🟢 **9 / 9 rutas PASS** (`allPassCls: true` — 8 rutas en `0.0000`, `/client/profile` en `0.0006`) y **9 / 9 rutas en `100/100` de Accesibilidad** (mediana de 5 pasadas). Ver detalle de elementos causantes (`layout-shifts` / `cls-culprits-insight`) y correcciones en [CLS-REPORT.md](CLS-REPORT.md).

---

## 6. Regresión de Calidad, Accesibilidad E2E y CI (`ux/integration`)

- **`npm run test` (Vitest):** ✅ **36 / 36 tests PASS** (0 fallos).
- **`npm run build` (`nx build:production`):** ✅ **0 errores**, `/client/dev/*` ausente del bundle de producción, `ngsw-config.json` incluye `/*.js` en grupo `prefetch` (chunks dinámicos de Firebase cacheados offline).
- **`npx nx lint fitcoach`:** ✅ **0 errores** (advertencias heredadas preexistentes documentadas abajo).
- **`npm run ux:audit -- --phase=despues --strict`:** ✅ **528 / 528 PASS**.
- **`npm run ux:audit -- --stress --strict`:** ✅ **96 / 96 PASS**.
- **Accesibilidad añadida y CLS estrés (`e2e/ux-audit/celebration-modal.spec.ts`):** ✅ **3 / 3 PASS**:
  - `.messages-area` con `role="log"` + `aria-label="Historial de mensajes"`.
  - Los 8 elementos `role="progressbar"` de la aplicación verificados con `aria-label` descriptivo.
  - Modal de celebración (`UnlockCelebrationComponent` + `ClientLayoutComponent`): `[inert]` se aplica y se retira limpiamente al cerrar por **botón**, **Escape** y **navegación atrás (`popstate`)**, restaurando el foco al disparador; en **navegación imperativa** (ej. `completeWorkout() → /client/progress`) se encola y reabre tras `NavigationEnd` para no perder la celebración.
  - CLS bajo estrés con título de 50+ caracteres + emojis en `/client/workout`: **$\le 0.01$ PASS**.
- **CI (GitHub Actions):** Workflow `.github/workflows/ux-ci.yml` con `permissions: contents: read`, `working-directory: fitcoach`, `node-version-file: fitcoach/.nvmrc`, `cache-dependency-path: fitcoach/package-lock.json`, `lint`, `test`, `build`, validación de exclusión `/client/dev/*`, `npx playwright install --with-deps chromium`, `npm run ux:audit -- --strict --no-screenshots --key-routes` y `celebration-modal.spec.ts`.

---

## 7. Deuda Técnica Documentada y Siguientes Pasos Recomendados

1. **Presupuesto de bundle inicial (`557.04 kB` > warning `500 kB`):** Preexistente desde `main` (`552.17 kB`), originado por `@angular/core`/`@angular/router` (`~205 kB`) y `@supabase/supabase-js` (`~180 kB`) cargados en el arranque por `supabase.client.ts` y `AuthService`. Firebase ya fue extraído a chunks dinámicos bajo demanda desde `FcmService` (`-49.27 kB` en `/client/dashboard`).
2. **Validación con datos reales y CI remoto:** Las mediciones de Lighthouse se ejecutaron contra build estático con mocks de Supabase y el CI se validó en local; falta la primera ejecución remota en GitHub Actions (Linux) y una pasada contra el entorno de desarrollo con datos reales.
3. **Presupuestos de CSS por componente (> warning `10 kB`, todos `< 20 kB` error):**
   - `today-workout.component.css`: `19.53 kB`
   - `client-progress.component.css`: `14.88 kB`
   - `chat.css`: `13.84 kB`
   - `routine-builder.component.css`: `12.76 kB`
   - `client-dashboard.component.css`: `11.76 kB`
   - `coach-dashboard.component.css`: `10.01 kB`
   *Recomendación:* extraer utilidades repetidas de tarjetas, cabeceras de sección y tablists a parciales compartidos bajo `src/styles/` o dividir subcomponentes presentacionales.
4. **Comportamiento de `set-env.js`:** Actualmente genera `production: true` tanto en `environment.prod.ts` como en `environment.ts`. El bloqueo de `/client/dev/*` funciona gracias a `ngDevMode`, pero conviene corregir `set-env.js` para mantener `production: false` en desarrollo.
5. **Advertencias ESLint heredadas y cambios locales previos al overhaul:** El repositorio contiene ~253 warnings ESLint preexistentes en archivos no tocados y cambios locales sin confirmar previos al rediseño (`src/app/core/auth/auth.service.ts`, `chat.service.ts`, `chat.store.ts`, `typing.service.ts`, `supabase/migrations/sprint8_*`) que deben gestionarse en su propia rama/PR independiente.

---

## 8. Checklist de Validación Manual (PENDIENTE)

> **IMPORTANTE:** Esta checklist requiere pruebas en dispositivos físicos reales y **NO debe marcarse como completada** hasta ejecutar cada verificación manualmente en iPhone y Android.

### 8.1 iPhone (iOS Safari + PWA instalada en Pantalla de Inicio)
- [ ] Instalar la PWA desde Safari ("Añadir a pantalla de inicio") y comprobar modo `standalone` sin barras duplicadas ni cortes en el *notch* / *Dynamic Island* (`env(safe-area-inset-top)`).
- [ ] Verificar que la barra inferior (`bottom-nav`) y el compositor de chat (`/client/chat`, `/coach/inbox`) respetan el indicador *Home* de iOS (`env(safe-area-inset-bottom)`) sin solaparse con controles táctiles.
- [ ] Comprobar en formularios de `/auth/login`, `/client/workout` (logger numérico), `/client/chat`, `/coach/clients` (buscador) y `/coach/routine-builder` que **ningún input dispara auto-zoom de Safari** (`font-size >= 16px`).
- [ ] Abrir el teclado virtual en `/client/chat` y `/client/workout` y confirmar que el campo activo y el botón de envío/guardado permanecen visibles y accesibles sin quedar ocultos bajo el teclado.
- [ ] Probar gestos táctiles reales (pulgar en una mano) en `/client/workout` (incremento/decremento peso/reps, registrar serie, pestañas Historial/Notas/Timer) y confirmar respuesta cómoda sin pulsaciones accidentales.
- [ ] Activar **VoiceOver** en iOS y recorrer: navegación principal (`nav`), landmarks, pestañas (`role="tablist"` / `aria-selected`) en `/client/workout` y `/coach/clients/:clientId`, barras de progreso (`role="progressbar"`) en `/client/rank` y `/client/dashboard`, anuncios `aria-live="polite"` al copiar código en `/coach/invite-codes` y atrapado de foco al abrir/cerrar el modal de celebración.
- [ ] Probar rotación a modo apaisado (*landscape*) en iPhone y verificar que no aparece scroll horizontal ni cabeceras que consuman > 50% de la altura útil.

### 8.2 Android (Chrome + PWA instalada)
- [ ] Instalar la PWA desde Chrome y validar splash screen, icono, barra de estado (`theme-color`) y margen sobre la barra de gestos / botones del sistema Android.
- [ ] Confirmar que `interactive-widget=resizes-content` redimensiona correctamente el viewport en `/client/chat`, `/coach/inbox` y `/client/workout` al desplegar Gboard / teclado Android sin ocultar el compositor ni el último mensaje.
- [ ] Probar el botón de copiar/compartir código de invitación en `/coach/invite-codes` (Portapapeles + Web Share API nativa si aplica) y verificar feedback visual y auditivo.
- [ ] Simular modo avión / pérdida de conexión en la PWA instalada y verificar el banner de reconexión / vista `/offline` con botón de reintento accesible.
- [ ] Activar **TalkBack** en Android y validar orden de lectura lógico, etiquetas de todos los botones de solo icono (notificaciones, cerrar modal, subir/bajar ejercicio en `/coach/routine-builder`, ver/ocultar contraseña en Auth) y anuncios de error en formularios.

### 8.3 Preferencias de Accesibilidad del Sistema Operativo (iOS y Android)
- [ ] Alternar el tema del sistema (Claro ↔ Oscuro) y el selector de tema en `/client/profile` comprobando legibilidad al sol (tema claro) y en gimnasio con poca luz (tema oscuro), incluyendo badges metálicos de `/client/rank` y banners de `/client/profile/banner`.
- [ ] Aumentar el tamaño de texto del sistema (*Dynamic Type* en iOS / Tamaño de fuente al máximo en Android) y confirmar que no se truncan cifras críticas ni se solapan botones en `/client/workout`, `/client/dashboard` y `/coach/routine-builder`.
- [ ] Activar **Reducir movimiento** en ajustes de accesibilidad del SO y confirmar que animaciones de racha, confetti/celebración y transiciones respetan `prefers-reduced-motion: reduce`.
