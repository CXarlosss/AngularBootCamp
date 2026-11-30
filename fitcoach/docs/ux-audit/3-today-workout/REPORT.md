# Informe de Auditoría y Verificación — Sección 3: Entreno de Hoy y Quick-Log

> **Estado del Gate:** ✅ **PASS COMPLETO (22/22 estricto)**  
> **Ramas Git:** `ux/3-today-workout` (commit `10dd924`) → refinamiento estructural en `ux/3-today-workout-layout`  
> **Fecha:** 2026-11-24  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 3: Entreno de hoy y quick-log** constituye la pantalla crítica de uso real en gimnasio (`/client/workout`, `/client/workout/:dayId`), incluyendo el registro rápido en la zona del pulgar (`fc-workout-thumb-logger`), el temporizador de descanso flotante (`fc-workout-rest-timer`), las series completadas (`fc-workout-completed-sets`), el modal de edición de serie (`fc-workout-set-editor-modal`), la tarjeta de sugerencia de carga (`fc-weight-suggestion`) y el componente modular de quick-log (`app-set-input`).

En la línea base (`antes`), evaluada sobre una rutina activa real con ejercicios y series cargadas, la auditoría reveló problemas graves de ergonomía táctil, legibilidad en modo claro y uso de colores rígidos fuera de tokens:
- **43 fallos críticos táctiles (< 24px, violación WCAG 2.2 AA 2.5.8):** `textarea.note-textarea` medía `23.5px` de alto (`font-size: 13px`, provocando además auto-zoom en iOS Safari) y el chip `-1` en repeticiones medía `23.6x24px`. El botón `clear-note` medía `22x22px`.
- **131 advertencias comerciales de objetivos táctiles (< 44px):** botones de sensaciones (`btn-feeling.like` / `dislike` de 30px y 36px), todos los chips de ajuste rápido (`+1`, `+2.5`, `+5`, `-1`, `+1`, `+2` de 24px de alto con 4px de separación), steppers (`stepper-action-btn` de 40px de ancho en `<= 400px`), botón `prefill-btn`, chips de series completadas (38px), controles del temporizador (`-15s`, `+15s`, `Saltar` de 38px/32px) y steppers del modal de edición (34px en móvil).
- **Defecto visual severo en tema claro (evidenciado en capturas):** `.workout-header`, `.exercise-card.active .ex-card-header` y `.complete-banner` tenían fondos oscuros codificados (`rgba(8, 10, 15, 0.85)`, `#1a1f2b`, `rgba(17, 20, 27, 0.94)`), volviendo prácticamente ilegible el texto oscuro del tema claro; los botones primarios usaban `color: var(--text)` en lugar de `var(--accent-contrast)` y los textos secundarios empleaban `var(--c-overlay-20..50)` sin contraste AA.
- **Solapamiento con navegación inferior en móvil:** `.complete-banner` (`bottom: 0`) y `.rest-timer-dock` (`bottom: 24px`) se superponían a `.bottom-nav` (`--nav-height-mobile: 72px`) en viewports `< 768px`.

Tras la refactorización integral basada exclusivamente en `src/styles/tokens.css`, el rediseño de la zona del pulgar con container queries y retícula táctil $\ge 44\times44\text{px}$ con separación $\ge 8\text{px}$, la conversión del editor de series a bottom sheet en móvil y la alineación de contraste AA/AAA en ambos temas, la verificación estricta (`--phase=despues --strict`) certifica **22/22 combinaciones PASS: 0 desbordamientos horizontales, 0 fallos críticos táctiles, 0 advertencias táctiles (< 44px) y 0 violaciones axe-core**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 43 fallos | **0 fallos** | -43 | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 131 advertencias | **0 advertencias** | -131 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Contraste AA en Dark y Light** | Header y CTA rotos en tema claro | **100% tokenizado con contraste AA/AAA** | Corregido | ✅ **PASS** |
| **Inputs Móviles (≥ 16px, inputmode, tabular-nums)** | Textareas 13px; quick-log sin `inputmode` | **Todos $\ge 16\text{px}$, `decimal`/`numeric`, `tabular-nums`** | Corregido | ✅ **PASS** |
| **Sin Solapes con Bottom Nav / Sidebar / Teclado** | Banner y timer tapaban bottom nav | **Offsets dinámicos + `scroll-margin` + safe areas** | Corregido | ✅ **PASS** |
| **Modales Responsivos** | Diálogo centrado fijo con steppers 34px | **Bottom sheet móvil / diálogo escritorio, $\ge 44\text{px}$** | Corregido | ✅ **PASS** |
| **Jerarquía de Encabezados y ARIA** | Salto `h1` → `h3`; sin `aria-pressed` | **`h1` → `h2`, `aria-pressed`, `role="group"`** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Ergonomía de Gimnasio en la Zona del Pulgar (`workout-thumb-logger.component.ts` & `set-input.component.ts`)**:
   - Se reestructuró `.control-card` con `container-type: inline-size`: en contenedores `< 520px` los bloques Peso y Repeticiones apilan limpiamente y en `>= 520px` (landscape / tablet / escritorio) pasan a 2 columnas.
   - Los chips de ajuste rápido (`+1`, `+2.5`, `+5`, `-1`, `+1`, `+2`) se organizaron bajo el campo numérico en una retícula de 3 columnas (`grid-template-columns: repeat(3, minmax(var(--touch-target-min), 1fr))`) con `min-height: var(--touch-target-min)` (`44px`) y `gap: var(--touch-target-gap)` (`8px`), evitando toques accidentales con sudor o fatiga y cabiendo holgadamente a 320px.
   - Los botones stepper (`-` / `+`) garantizan `min-width: 44px` y `min-height: 48px` en todo el espectro de resoluciones (eliminada la reducción a 40px bajo 400px).
   - Todos los campos numéricos llevan `inputmode="decimal"` (peso) o `inputmode="numeric"` (reps), `autocomplete="off"`, `font-size: clamp(1.125rem, 4vw, 1.375rem)` ($\ge 18\text{px}$ anti-zoom iOS), `tabular-nums` y `scroll-margin` vertical para mantenerse visibles con el teclado virtual abierto.

2. **Notas y Selector de Sensaciones (`today-workout.component.ts` & `.css`)**:
   - `.btn-feeling` elevado a `min-height: var(--touch-target-min)` (`44px`) con `flex: 1 1 130px`, `gap: var(--touch-target-gap)` (`8px`) y `[attr.aria-pressed]` para lectores de pantalla.
   - `.note-textarea` elevada a `min-height: var(--touch-target-min)` (`44px`) y `font-size: var(--input-font-size, 1rem)` (`16px`), eliminando de raíz las 22 violaciones críticas WCAG 2.2 AA (2.5.8) y el auto-zoom en iOS.
   - `.clear-note` elevado de `22x22px` a `44x44px`.
   - Jerarquía de encabezados corregida de `h1` → `h3` a `h1` → `h2`.

3. **Migración 100% a `tokens.css` y Corrección de Tema Claro/Oscuro**:
   - Eliminados todos los valores hexadecimales y `rgba(...)` oscuros codificados en `today-workout.component.css`, `workout-thumb-logger.component.ts`, `workout-rest-timer.component.ts`, `workout-completed-sets.component.ts`, `workout-set-editor-modal.component.ts`, `weight-suggestion.component.scss` y `set-input.component.ts`.
   - Todas las superficies, cabeceras, badges de estado (`online`/`offline`/`syncing`/`pending`) y botones primarios usan ahora tokens semánticos (`--bg`, `--surface`, `--surface-2`, `--glass-surface`, `--accent`, `--accent-contrast`, `--badge-*-bg/text`).
   - Envoltorio de todos los estados `:hover` en `@media (hover: hover)` y soporte completo a `@media (prefers-reduced-motion: reduce)`.

4. **Cero Solapamientos con Navegación y Safe Areas (`dvh`/`svh`)**:
   - `.workout-screen` usa `min-height: 100dvh; min-height: 100svh;` con `padding-bottom` compensando `--nav-height-mobile` + banner + `env(safe-area-inset-bottom)`.
   - `.complete-banner` y `.rest-timer-dock` se posicionan por encima de `.bottom-nav` en móvil (`< 768px`) y desplazados `left: 240px` en escritorio (`>= 768px`) para no tapar el sidebar ni la barra inferior.
   - En móvil landscape (`max-height: 440px`), `.complete-banner` compacta a fila horizontal para preservar espacio de lectura.

5. **Bottom Sheet Móvil para Edición de Series (`workout-set-editor-modal.component.ts`)**:
   - En móvil (`< 640px`) se presenta como bottom sheet anclado abajo con `env(safe-area-inset-bottom)` y bordes superiores redondeados; en escritorio (`>= 640px`) como diálogo centrado.
   - Separación de ajustes finos (`-0.5`/`+0.5`, `-1`/`+1`) y gruesos (`-2.5 kg`/`+2.5 kg`, `-5`/`+5`) en dos filas ergonómicas con objetivos $\ge 44\times44\text{px}$ y `gap: 8px`, sin compresión a 320px.

6. **Mejora en el Arnés de Auditoría (`e2e/ux-audit/audit-helpers.ts`)**:
   - Se corrigió `applyTheme` para sincronizar `data-theme` tanto en `document.documentElement` como en `document.body` (evitando que `body[data-theme='light']` pisara las capturas en modo oscuro).
   - Se poblaron ejercicios reales para los 7 días de la semana en el mock de desarrollo de `assigned_routines` con `reps` numéricos, garantizando determinismo total independientemente del día de la semana.

7. **Rediseño Estructural Opción A — Logger Primero, Pestañas de Contexto y Master-Detail (`ux/3-today-workout-layout`)**:
   - **Eliminación del apilamiento «muñeca rusa» y orden natural de prioridad**: El workspace del ejercicio activo ahora presenta de arriba a abajo: header compacto → nota del entrenador en callout superior (colapsable si supera 2 líneas o contiene saltos de línea, con botón `Ver más`/`Ver menos` $\ge 44\times44\text{px}$) → series completadas → píldora inline de sugerencia (`fc-weight-suggestion [compact]="true"`, con acción `Aplicar` $\ge 44\times44\text{px}$ y despliegue opcional del detalle de 1RM/%PR sin duplicar PR ni semana pasada) → `<fc-workout-thumb-logger>` inmediatamente arriba del pliegue.
   - **Pestañas accesibles para contexto secundario**: Implementación del patrón WAI-ARIA Tabs (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `role="tabpanel"` y navegación por teclado `ArrowLeft`/`ArrowRight`/`Home`/`End` en cada tab) con objetivos táctiles $\ge 44\times44\text{px}$ y separación $\ge 8\text{px}$ para alternar limpiamente entre **Historial y PR** (`fc-weight-comparison` + `fc-pr-prediction`) y **Sensaciones y nota** (`btn-feeling` + `<textarea>`).
   - **Lista colapsada limpia**: En `.exercises-list`, los ejercicios `.future` y `.done` muestran filas limpias de una línea con indicador discreto `fc-icon[name="info"]` (`ariaLabel="Tiene nota del entrenador"`) en lugar de párrafos largos `.coach-note`.
   - **Master-Detail en escritorio ($\ge 1024\text{px}$)**: Layout CSS Grid de 2 columnas con rail izquierdo sticky (`320px`) para cambiar rápidamente entre los ejercicios del día y columna derecha (`1fr`) dedicada al workspace activo, sin duplicar `<fc-workout-thumb-logger>` ni IDs en el DOM.
   - **Tokenización integral de `weight-suggestion`, `weight-comparison` y `pr-prediction`**: Eliminados todos los colores oscuros codificados (`#9CA3AF`, `#F3F4F6`, `#FFF`, `rgba(255,255,255,0.03)`), garantizando contraste AA en ambos temas (claro y oscuro), `tabular-nums` en todas las métricas y cabecera no solapada en `weight-comparison`.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas se encuentran almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/3-today-workout/antes/`
  - [today-workout-screen--390x844--dark.png](antes/today-workout-screen--390x844--dark.png)
  - [today-workout-screen--390x844--light.png](antes/today-workout-screen--390x844--light.png)
  - [today-workout-screen--320x568--dark.png](antes/today-workout-screen--320x568--dark.png)
  - [today-workout-screen--844x390--dark.png](antes/today-workout-screen--844x390--dark.png)
- **Después (Verificado — Opción A Master-Detail):** `docs/ux-audit/3-today-workout/despues/`
  - [today-workout-screen--390x844--dark.png](despues/today-workout-screen--390x844--dark.png)
  - [today-workout-screen--390x844--light.png](despues/today-workout-screen--390x844--light.png)
  - [today-workout-screen--320x568--dark.png](despues/today-workout-screen--320x568--dark.png)
  - [today-workout-screen--844x390--dark.png](despues/today-workout-screen--844x390--dark.png)
  - [today-workout-screen--1024x768--dark.png](despues/today-workout-screen--1024x768--dark.png)
  - [today-workout-screen--1440x900--dark.png](despues/today-workout-screen--1440x900--dark.png)
  - [today-workout-screen--1440x900--light.png](despues/today-workout-screen--1440x900--light.png)
  - [today-workout-screen--390x844--dark--text-200.png](despues/today-workout-screen--390x844--dark--text-200.png)
  - [today-workout-screen--390x844--dark--reduced-motion.png](despues/today-workout-screen--390x844--dark--reduced-motion.png)

---

## 5. Veredicto Final

La **Sección 3: Entreno de hoy y quick-log** cumple el **100% de los criterios del Gate de Salida** sin modificar lógica de negocio, stores ni servicios. Se autoriza el cierre y avance a la **Sección 4: Home / dashboard del cliente**.

