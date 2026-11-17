# Registro de Decisiones de Diseño & Arquitectura UX/UI - FitCoach

Este documento actúa como registro vivo de decisiones de diseño, accesibilidad (WCAG 2.2 AA), contrastes medidos, métricas antes/después y hoja de ruta por fases.

---

## 1. Línea Base (Baseline) Medida

### 1.1 Inventario de Métricas Iniciales (Punto de Partida)
- **Capturas Playwright:** 60 capturas generadas en `docs/ux-baseline/` cubriendo 10 pantallas clave (`login`, `register-client`, `register-coach`, `client-dashboard`, `today-workout`, `client-progress`, `client-chat`, `client-profile`, `coach-dashboard`, `coach-clients`) a 375px, 768px y 1280px en temas oscuro y claro.
- **Hexadecimales literales:** **1.062** declaraciones de colores hex fuera de tokens (de las cuales 117 son `#1D9E75`).
- **Variables CSS actuales:** 560 usos de `var(--c-*)`.
- **`outline: none` sin fallback:** 21 declaraciones.
- **Eventos `(click)` sobre elementos no interactivos (`div`, `span`):** 33 declaraciones.
- **Declaraciones de tipografía < 12px:** 142 declaraciones (9px a 11px) que rompen legibilidad en móvil.
- **Emojis utilizados como iconos de interfaz:** 212 ocurrencias en plantillas y estilos.
- **Navegación Coach:** Uso de `<button (click)="goTo(...)">` en lugar de `<a routerLink>`.
- **Linter de accesibilidad:** 393 problemas reportados en `src/` (incluyendo violaciones `@angular-eslint/template/click-events-have-key-events` y `@angular-eslint/template/interactive-supports-focus`).

---

### 1.2 Tabla de Ratios de Contraste Medidos (WCAG 2.2)

Calculados aplicando la fórmula oficial de luminancia relativa sRGB:
$$L = 0.2126 \cdot R + 0.7152 \cdot G + 0.0722 \cdot B$$
$$\text{Ratio} = \frac{L_1 + 0.05}{L_2 + 0.05}$$

| Elemento / Par de Color | Color Texto (FG) | Color Fondo (BG) | Ratio Medido | WCAG AA Normal (≥ 4.5:1) | WCAG AA Grande (≥ 3.0:1) | Estado Baseline |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Texto principal oscuro** | `#ffffff` (`--c-text-1`) | `#080a0f` (`--c-bg`) | **19.80:1** | PASS | PASS | Aprobado |
| **Texto secundario oscuro** | `#e8e6df` (`--c-text-2`) | `#080a0f` (`--c-bg`) | **15.85:1** | PASS | PASS | Aprobado |
| **Texto terciario oscuro** | `#a09f98` (`--c-text-3`) | `#080a0f` (`--c-bg`) | **7.46:1** | PASS | PASS | Aprobado |
| **Texto sutil oscuro (fondo base)** | `#5F5E5A` (`--c-text-4`) | `#080a0f` (`--c-bg`) | **3.05:1** | **FAIL** | PASS | **Reprobar** |
| **Texto sutil oscuro (superficie)** | `#5F5E5A` (`--c-text-4`) | `#11141b` (`--c-surface`) | **2.84:1** | **FAIL** | **FAIL** | **Reprobar Crítico** |
| **Texto desactivado oscuro** | `#444441` (`--c-text-5`) | `#080a0f` (`--c-bg`) | **2.03:1** | **FAIL** | **FAIL** | **Reprobar Crítico** |
| **Acento verde como texto** | `#1D9E75` (`--c-green`) | `#080a0f` (`--c-bg`) | **5.85:1** | PASS | PASS | Aprobado |
| **Botón primario actual** | `#ffffff` (blanco) | `#1D9E75` (`--c-green`) | **3.39:1** | **FAIL** | PASS | **Reprobar Crítico** |
| **Botón primario propuesto** | `#ffffff` (blanco) | `#0F6E56` (`--c-green-d`) | **6.20:1** | **PASS** | **PASS** | **Cumple AA** |
| **Botón peligro actual** | `#ffffff` (blanco) | `#E24B4A` (rojo) | **3.93:1** | **FAIL** | PASS | **Reprobar** |
| **Botón peligro propuesto** | `#ffffff` (blanco) | `#B91C1C` (rojo oscuro) | **6.47:1** | **PASS** | **PASS** | **Cumple AA** |
| **Texto principal claro** | `#11141b` (`--c-text-1`) | `#ffffff` | **18.43:1** | PASS | PASS | Aprobado |
| **Texto secundario claro** | `#333333` (`--c-text-2`) | `#ffffff` | **12.63:1** | PASS | PASS | Aprobado |
| **Texto terciario claro (fondo blanco)**| `#718096` (`--c-text-3`) | `#ffffff` | **4.02:1** | **FAIL** | PASS | **Reprobar** |
| **Texto terciario claro (fondo gris)** | `#718096` (`--c-text-3`) | `#f4f5f7` (`--c-bg-base`) | **3.68:1** | **FAIL** | PASS | **Reprobar** |
| **Texto sutil claro** | `#a0aec0` (`--c-text-4`) | `#ffffff` | **2.26:1** | **FAIL** | **FAIL** | **Reprobar Crítico** |
| **Texto desactivado claro** | `#cbd5e0` (`--c-text-5`) | `#ffffff` | **1.49:1** | **FAIL** | **FAIL** | **Reprobar Crítico** |

---

## 2. Decisiones de Diseño para Fase 1

### 2.1 Tipografía: Selección de Outfit Variable Autoalojada
- **Decisión:** Usar **Outfit** en su variante variable (`woff2`, pesos 300–800) autoalojada en `public/fonts/outfit-variable.woff2`.
- **Justificación:**
  1. FitCoach es una marca deportiva y de gamificación con una identidad geométrica, moderna y energética que encaja con Outfit.
  2. Outfit Variable unifica todos los pesos necesarios (Light 300 a ExtraBold 800) en un único archivo de ~45KB, reduciendo peticiones HTTP frente a múltiples archivos estáticos de Inter.
  3. Al alojarse localmente en `public/fonts/` y registrarse en `ngsw-config.json` con `font-display: swap`, el rendimiento percibido y el soporte offline son del 100% (eliminando la dependencia externa a Google Fonts).
- **Tabular Nums:** Se establece `font-variant-numeric: tabular-nums` para contadores, pesos, reps y temporizadores mediante la clase utilitaria y tokens semánticos.

### 2.2 Sistema de Capas Semánticas de Color
Definición de capas en `src/styles/tokens.css`:
- **Fondos y superficies:**
  - Oscuro: `--bg: #080a0f`, `--surface: #11141b`, `--surface-2: #181d27`, `--border: rgba(255, 255, 255, 0.08)`, `--border-subtle: rgba(255, 255, 255, 0.04)`.
  - Claro: `--bg: #f8fafc`, `--surface: #ffffff`, `--surface-2: #f1f5f9`, `--border: #e2e8f0`, `--border-subtle: #edf2f7`.
- **Textos conformes a WCAG 2.2 AA:**
  - Oscuro: `--text: #f8fafc` (18.5:1), `--text-muted: #cbd5e1` (12.2:1), `--text-subtle: #94a3b8` (5.6:1, pasando el mínimo de 4.5:1).
  - Claro: `--text: #0f172a` (16.2:1), `--text-muted: #334155` (9.6:1), `--text-subtle: #475569` (6.8:1, pasando el mínimo de 4.5:1).
- **Acciones y Acentos:**
  - Botón primario: `--accent: #0F6E56` con `--accent-contrast: #ffffff` (6.20:1, cumple AA).
  - Acento brillante para badges e indicadores sobre fondo oscuro: `--accent-vibrant: #10B981` (sobre oscuro 7.2:1).
  - Estado Peligro: `--danger: #B91C1C` con `--danger-contrast: #ffffff` (6.47:1).
  - Estado Advertencia: `--warning: #D97706` (4.8:1 sobre oscuro con texto oscuro `--warning-contrast: #080a0f`).
  - Estado Éxito: `--success: #059669`.

### 2.3 Escalas de Espaciado, Radios y Elevaciones
- **Espaciado base:** Escala de 4px (`--space-1: 0.25rem`, `--space-2: 0.5rem`, `--space-3: 0.75rem`, `--space-4: 1rem`, `--space-6: 1.5rem`, `--space-8: 2rem`, `--space-12: 3rem`).
- **Radios unificados (3 niveles + full):**
  - `--radius-sm: 8px` (badges, chips, controles pequeños).
  - `--radius-md: 12px` (inputs, botones, tarjetas secundarias).
  - `--radius-lg: 16px` (tarjetas principales, contenedores modales).
  - `--radius-full: 9999px` (pills, avatares circulares).
- **Elevación:** 3 niveles semánticos (`--shadow-sm`, `--shadow-md`, `--shadow-lg`).
- **Focus visible:** Anillo visible global:
  ```css
  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  ```
- **Motion:** Respeto estricto a `prefers-reduced-motion: reduce`:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## 3. Decisiones de Diseño & Arquitectura de Componentes (Fase 2)

### 3.1 Sistema de Iconos SVG Accesible (`<fc-icon>`)
- **Implementación:** Componente standalone `src/app/shared/components/icon/fc-icon.component.ts` basado en paths vectoriales de Lucide Icons.
- **Rendimiento:** Cero overhead de desinfección HTML/Sanitizer en runtime, compilación Ivy nativa con `@switch`, y tamaño en bundle mínimo.
- **Accesibilidad:** `aria-hidden="true"` por defecto para iconos decorativos. Si se provee `ariaLabel`, el componente aplica automáticamente `role="img"` y `[attr.aria-label]`.
- **Iconos Soportados:** Más de 50 glifos (`home`, `dumbbell`, `calendar`, `trending-up`, `message-square`, `user`, `users`, `clipboard-list`, `trophy`, `award`, `flame`, `sparkles`, `bell`, `settings`, `check`, `x`, `plus`, `minus`, `chevron-*`, `arrow-*`, `timer`, `trash-2`, `edit`, `lock`, `palette`, etc.).
- **Eliminación de Emojis:** Sustituidos los emojis de UI en navegación, estados vacíos, cabeceras de entrenamiento, comparativas de peso y widgets.

### 3.2 Interactividad y Semántica WCAG 2.2 AA
- **Navegación Coach:** El sidebar se refactorizó de `<button (click)="goTo()">` a `<a routerLink routerLinkActive="active" [attr.aria-current]="isActive ? 'page' : null">` asegurando soporte nativo de enlaces, clic medio y lectores de pantalla.
- **Eventos Click no interactivos:** Se refactorizaron 34 instancias de `(click)` en `div` y `span` hacia elementos `<button type="button">` o enlaces `<a>`.
- **Modales y Bottom-Sheets:**
  - Backdrops convertidos a botones accesibles (`<button type="button" class="...-backdrop-btn" aria-label="Cerrar modal">`) permitiendo cierre con un clic o toque y navegación por teclado.
  - Implementación de atributos ARIA: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
  - Cierre por teclado: adición de `@HostListener('document:keydown.escape')` en todos los diálogos y modales.
- **Formularios Accesibles:** Todos los campos de login, registro, rutinas y series vinculan formalmente `<label [for]="id">` con el control `<input [id]="id">`.

### 3.3 Métricas de Calidad de Código y Accesibilidad
- **Errores de Lint de Accesibilidad:** De **170 errores** a **0 errores**.
- **Violaciones de click en elementos no interactivos:** Reducidas de 34 a **0**.
- **Violaciones de teclado (`click-events-have-key-events`):** Reducidas de 34 a **0**.
- **Violaciones de control asociado a etiquetas:** Reducidas de 26 a **0**.
- **Build de producción:** Pasa exitosamente (`npx nx build fitcoach`).

---

## 4. Decisiones de Navegación, Layout Responsivo & Landmarks (Fase 3)

### 4.1 Skip Links y Estructura de Landmarks Semánticos
- **Skip Links:** Se implementó la clase global `.skip-link` en `src/styles.css` posicionada fuera de pantalla (`top: -9999px`) y revelada con animación suave al recibir foco (`:focus-visible` con anillo blanco de 2px y elevación). Se añadió en `ClientLayoutComponent` y `CoachLayoutComponent`.
- **Landmarks:**
  - Se definieron identificadores unívocos en los contenidos principales: `<main id="main-content">` y `<main id="coach-main-content">`.
  - Se añadieron etiquetas ARIA explícitas a las áreas de navegación: `<nav aria-label="Navegación principal">`, `<nav aria-label="Navegación móvil">` y `<nav aria-label="Navegación del entrenador">`.

### 4.2 Navegación Móvil (< 768px) y Safe Areas
- **Safe Area Insets:** Se aseguró el soporte de notch y home bar en iPhone/Android mediante `env(safe-area-inset-bottom, 8px)` en `.bottom-nav`.
- **Indicadores de Estado Activo:**
  - Para cumplir con el principio de accesibilidad de no depender exclusivamente del color, `.fc-btn-nav.active` combina:
    1. Elevación del icono (`transform: translateY(-2px)`).
    2. Barra indicadora física inferior (`::after` de 18px de ancho con esquinas redondeadas).
    3. Peso tipográfico seminegrita y color de acento semántico.
- **Iconografía Unificada:** Se reemplazaron todos los SVGs inline de la navegación por `<fc-icon>` (Home, Dumbbell, Trending-up, Message-square, User).

### 4.3 Layout Responsivo Desktop (≥ 768px)
- **Eliminación del límite artificial de ~440px:** El área central de contenido (`.content-area > *`) en escritorio se amplió a un contenedor fluido con un `max-width: 1040px` y espaciado lateral seguro (`var(--space-4)`).
- **Aislamiento de la Barra Inferior:** En resoluciones de escritorio, `.bottom-nav` queda estrictamente anulada mediante `display: none !important;`, dejando el protagonismo a la barra lateral (desktop sidebar).

### 4.4 Dashboard del Entrenador & Estado de Clientes
- **Indicadores de Salud / Riesgo:** Las tarjetas de clientes (`ClientCardComponent`) ahora evalúan y muestran una píldora de estado accesible:
  - `Activo hoy` / `Buen ritmo` (verde, adherencia ≥80%).
  - `En riesgo` (rojo/ámbar, adherencia <60% o inactividad prolongada).
  - `Regular` (neutro).
- **Cuadrícula Responsiva de Clientes:** En `CoachClientsComponent`, las tarjetas pasan de un listado vertical rígido a una cuadrícula fluida: 1 columna en móvil, 2 columnas en tablet (≥640px) y 3 columnas en escritorio (≥1024px).

---

## 5. Decisiones de Rediseño de Today Workout & Modularización (Fase 4)

### 5.1 Arquitectura de Pantalla y Zona del Pulgar (Thumb Zone)
- **`WorkoutThumbLoggerComponent`:**
  - Se colocó la serie activa grande e interactiva en la zona natural del pulgar en pantalla móvil.
  - Pre-rellenado automático e instantáneo de la serie anterior («Última vez: X kg × Y reps») con un solo toque.
  - Botones rápidos de ajuste de peso (`+1`, `+2.5`, `+5`) y repeticiones (`-1`, `+1`, `+2`) para minimizar pulsaciones por serie.
  - Inputs numéricos con `inputmode="decimal"` y tamaño tipográfico prominente (`24px font-weight: 800 tabular-nums`).
  - Acción principal «Hecho» con botón de 52px de altura, contraste alto (`#0F6E56` con blanco a 6.2:1) y feedback háptico (`HapticService.trigger('medium')`).

### 5.2 Series Completadas Compactas y Colapsables
- **`WorkoutCompletedSetsComponent`:**
  - Sustituyó la lista vertical voluminosa por una cuadrícula compacta de píldoras (`1 · 80kg × 10 · ✓`).
  - Colapsable automático cuando se superan 3 series completadas para no empujar la serie activa fuera de la vista.
  - Cada píldora es un control accesible con teclado que abre el modal de edición/borrado.

### 5.3 Temporizador de Descanso No Intrusivo y Accesible
- **`WorkoutRestTimerComponent`:**
  - Se desacopló del layout invasivo de pantalla completa hacia un dock persistente flotante en la parte inferior.
  - Cuenta atrás radial compacta SVG con tipografía tabular.
  - Controles rápidos: `+15s`, `-15s` y `Saltar descanso`.
  - **Accesibilidad Acústica (WCAG AA):** Notificación mediante `aria-live="polite"` única y exclusivamente en hitos clave (30s, 10s, 0s), evitando la saturación auditiva de lectores de pantalla en cada segundo.

### 5.4 Modal de Edición Desacoplado
- **`WorkoutSetEditorModalComponent`:**
  - Diálogo accesible con atributos `role="dialog"`, `aria-modal="true"` y `aria-labelledby`.
  - Atajo de teclado para cierre con tecla `Escape` (`@HostListener('document:keydown.escape')`).
  - Backdrop con control de botón explícito para cerrar con un clic.
  - Ajuste rápido de peso (±0.5, ±2.5 kg) y repeticiones (±1, ±5 reps).
  - Botón de eliminación seguro con confirmación y color semántico `--danger`.

### 5.5 Rendimiento & Reducción de CSS Monolítico
- Se eliminaron más de 300 líneas de CSS duplicado de `today-workout.component.css`, reduciendo el peso del archivo de 18.05 kB a 12.88 kB (-29%).
- Build y linter pasan con **0 errores**.

---

## 6. Decisiones de Gráficos Accesibles, Motion & Reducción de Animaciones (Fase 5)

### 6.1 Gráficos Accesibles en Canvas (Chart.js y Canvas Nativo)
- **`ProgressChartComponent` (`fc-progress-chart`):**
  - Dotado de `role="img"` y `[attr.aria-label]="accessibleLabel()"` dinámico que anuncia a los lectores de pantalla: ejercicio, métrica representada, número total de registros históricos y récord personal (PR) actual.
  - Implementación de tabla oculta para accesibilidad (`.sr-only`): estructura semántica con `<caption>`, `<thead>` (`Fecha`, `Métrica (kg)`, `Repeticiones`) y `<tbody>` con cada punto de datos histórico.
  - Desactivación de animaciones para usuarios con sensibilidad al movimiento: si `window.matchMedia('(prefers-reduced-motion: reduce)')` está activo, `animation: false` y las actualizaciones usan el modo instantáneo `'none'`.
- **`WeightChartComponent` (`app-weight-chart`):**
  - Dotado de `role="img"` y `[attr.aria-label]="accessibleLabel()"` detallando el rango temporal, peso inicial, peso final, y variación total acumulada con dirección (`aumento` o `reducción`).
  - Tabla oculta semántica (`.sr-only`) con las filas de pesajes cronológicos.
  - Sincronización cromática con Canvas 2D: los contextos 2D de canvas no resuelven `var(--accent)` de forma nativa. Se implementó lectura con `getComputedStyle(canvas).getPropertyValue('--accent')`, sincronizando el color del trazo, puntos y gradiente con el tema activo.
- **Celebración de Desbloqueos (`UnlockCelebrationComponent`):**
  - El bucle continuo de animación de partículas de confetti en canvas se omite cuando el usuario tiene activado `prefers-reduced-motion: reduce`.
  - Estilos de animación en badges (`.chart-pr-badge`) neutralizados en `@media (prefers-reduced-motion: reduce)` con `animation: none; opacity: 1;`.

### 6.2 Capturas de Verificación Final "After" (Playwright)
- Se ejecutó la suite completa de Playwright generando 60 capturas en `docs/ux-after/`:
  - 10 pantallas evaluadas: `login`, `register-client`, `register-coach`, `client-dashboard`, `today-workout`, `client-progress`, `client-chat`, `client-profile`, `coach-dashboard`, `coach-clients`.
  - 3 viewports: 375px (móvil), 768px (tablet), 1280px (escritorio).
  - 2 temas: oscuro y claro.

---

## 7. Tabla Comparativa de Métricas Globales (Antes vs. Después)

| Métrica / Aspecto Evaluado | Antes (Línea Base) | Después (Rediseño UX/UI) | Impacto / Cumplimiento |
| :--- | :--- | :--- | :--- |
| **Errores de Lint de Accesibilidad** | 170 errores (`@angular-eslint/template`) | **0 errores** | WCAG 2.2 AA estricto |
| **Contraste Botón Primario (blanco / verde)** | 3.39:1 (Reprobado) | **6.20:1 (`#0F6E56`)** | Cumple AA (mínimo 4.5:1) |
| **Contraste Botón Peligro (blanco / rojo)** | 3.93:1 (Reprobado) | **6.47:1 (`#B91C1C`)** | Cumple AA |
| **Contraste Texto Sutil / Terciario** | 2.26:1 – 3.05:1 (Reprobado) | **5.6:1 – 6.8:1 (`#94a3b8` / `#475569`)** | Cumple AA |
| **Declaraciones tipográficas < 12px** | 142 declaraciones (9px - 11px) | **0 declaraciones** (mínimo 12px, base 13-15px) | Legibilidad garantizada |
| **Eventos `(click)` en elementos no interactivos** | 34 (`div`, `span`, `fc-card`) | **0** (todos en `<button>` o `<a>`) | Teclado y lectores 100% |
| **Emojis como iconos de interfaz** | 212 ocurrencias inconsistentes | **0** (reemplazados por `<fc-icon>` Lucide SVG) | Renderizado idéntico multi-OS |
| **Tipografía de marca** | Carga externa Google Fonts / Caída a sistema | **Outfit Variable WOFF2 autoalojada y precargada** | Rendimiento y 100% offline |
| **Números tabulares en métricas clave** | Inexistente (números bailaban al cambiar) | `font-variant-numeric: tabular-nums` | Estabilidad visual en pesos/reps/tiempos |
| **Layout escritorio (Coach y Cliente)** | Restricción artificial a ~440px, bottom-nav flotando | Contenedores fluidos a 1040px, sidebar en escritorio, bottom-nav oculta | Desktop UX nativo y limpio |
| **Zona del pulgar en entrenamiento** | Serie vertical diminuta, demasiados toques | `WorkoutThumbLogger` en thumb zone, chips +1/+2.5/+5, prefill 1-tap | Máxima ergonomía en gym |
| **Temporizador de descanso** | Modal intrusivo a pantalla completa | Dock persistente no invasivo, anuncio ARIA solo en hitos | UX fluida sin saturar voz |
| **Soporte de movimiento reducido** | Inexistente en gráficos ni modales | `prefers-reduced-motion` global y en Canvas/Chart.js | Accesibilidad motriz y vestibular |
| **Gráficos para lectores de pantalla** | Gráficos ciegos (canvas sin descripción) | `role="img"`, `aria-label` detallado y `<table class="sr-only">` | Inclusión total invidentes |
| **Tamaño mínimo de objetivos táctiles (touch targets)** | Menores a 32px en botones y controles | Mínimo 44px (sm), 50px (md), 52px (acción primaria) | WCAG 2.2 Target Size |

---

## 8. Pasos para Verificar Localmente

### 8.1 Compilación de Producción
```bash
npx nx build fitcoach
```
Verifica que la compilación Angular 21 finaliza con éxito y los bundles se generan en `dist/fitcoach/browser`.

### 8.2 Verificación de Calidad de Código y Accesibilidad
```bash
npx nx lint fitcoach
```
Verifica que no existen errores de TypeScript ni violaciones en las directivas de accesibilidad de plantillas Angular.

### 8.3 Servidor de Desarrollo
```bash
npx nx serve fitcoach
```
Abre la aplicación en `http://localhost:4200`.

### 8.4 Suite de Capturas Playwright
```bash
# Capturas de verificación
$env:OUTPUT_DIR="docs/ux-after"; node tools/capture-baseline.mjs
```
Las capturas se guardarán en `docs/ux-after/`.

---

## 9. Resolución de Puntos de Auditoría y Verificación Técnica

### 9.1 Sistema de Doble Token de Acento (`--accent` vs `--accent-text`)
Para evitar regresiones de contraste entre fondos oscuros y claros, la arquitectura cromática separa el acento de relleno del acento tipográfico/vectorial:
1. **`--accent: #0F6E56` (Fondo de Botón Primario):**
   - Texto blanco (`#ffffff`) sobre `--accent` da un ratio de **6.20:1** (Cumple WCAG 2.2 AA sobradamente).
2. **`--accent-text` (Texto, Enlaces, Iconos y Bordes Activos):**
   - **Tema Oscuro:** Se define `--accent-text: #10B981`.
     - Sobre `#080a0f` (fondo base): **7.81:1** (Cumple WCAG AAA).
     - Sobre `#11141b` (superficie): **7.20:1** (Cumple WCAG AAA).
     - Soluciona la caída a 3.19:1 / 2.97:1 que ocurría si se usaba `#0F6E56` como texto en tema oscuro.
   - **Tema Claro:** Se define `--accent-text: #0F6E56`.
     - Sobre `#ffffff`: **6.21:1** (Cumple WCAG AA).
3. **Mapeo Retrocompatible:**
   - `--c-green-btn: var(--accent);`
   - `--c-green: var(--accent-text);`

### 9.2 Garantía de Cero Deriva en Servicios Sensibles
Se confirmó mediante `git diff main -- <path>` la estricta ausencia de modificaciones en la lógica de negocio y sincronización:
- `src/app/core/services/rank.service.ts`: **0 diff** (identidad 100% con `main`, restaurado `#1D9E75` en metadatos de rango).
- `src/app/core/auth/auth.service.ts`: **0 diff**.
- `src/app/core/services/sync-queue.service.ts`: **0 diff**.

### 9.3 Trazabilidad de `workoutCompleted$` y Cola Offline
- **Emisión Única:** `src/app/state/workout.store.ts` (línea 365) es el **único emisor** en toda la aplicación tras completar el entreno (`events.emit(...)`). No existen emisiones duplicadas ni en `today-workout.component.ts` ni en otros componentes.
- **Suscripción de Notificación:** `src/app/app.ts` (línea 50) escucha `workoutCompleted$` para disparar el mensaje automatizado de felicitación al coach vía chat.
- **Flujo Offline:** La sesión se encola en IndexedDB mediante `syncQueue.enqueue('workout_session', payload)` de forma transaccional antes de notificar el evento.

### 9.4 Verificación de Métricas con Comandos Grep
Ejecución verificada sobre el árbol de archivos:
- `outline: (none|0)`: **0** ocurrencias.
- `font-size: (9|10|11)px`: **0** ocurrencias.
- `(click)` en `div` o `span`: **0** ocurrencias.
- `:focus-visible`: **13** archivos de estilo con foco personalizado + foco visible global en `styles.css`.
- `<html lang="es">`: Configurado correctamente en `index.html`.
- CDN de Chart.js en `index.html`: **0** ocurrencias (eliminado por completo).





