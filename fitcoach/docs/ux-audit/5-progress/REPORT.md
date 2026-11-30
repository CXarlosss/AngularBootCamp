# Informe de Auditoría y Verificación — Sección 5: Progreso y Métricas

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/5-progress`  
> **Fecha:** 2026-11-24  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 5: Progreso y métricas** (`/client/progress` y `/client/history`) concentra la analítica deportiva del atleta: indicadores clave (récords personales, proximidad a PR, días completados y mejor progreso), gráficos interactivos de evolución de fuerza (`fc-progress-chart` con selector de ejercicio y pestañas de 1RM Est. / Carga Máx / Volumen), evolución de peso corporal (`app-weight-chart` + `app-weight-bottom-sheet`), acceso rápido e historial detallado de sesiones (`workout-history.page`, `workout-detail-modal` y `set-editor`).

En la línea base (`antes`), la auditoría automatizada sobre las 44 combinaciones (2 rutas × 10 viewports × 2 temas + `text-200` y `reduced-motion`) y la inspección visual detectaron:
- **36 advertencias táctiles (`< 44px`):** `button.empty-cta` (`35px` de altura) en `/client/progress` y `button.back-btn` (`37.4×40px` / `40×40px`) en `/client/history`.
- **5 violaciones serias en `axe-core` (`color-contrast`):** provocadas por animaciones de entrada en cascada con `opacity: 0` en `client-progress.component.css`, además de colores rígidos en tema claro (botón de retorno blanco invisible sobre fondo claro y CTA de estado vacío oscuro sobre verde en `/client/history`, y superficies oscuras fijas en `workout-detail-modal` y `set-editor`).
- **Solapamiento y desfase visual en gráficos y controles:** el badge `.chart-pr-badge` se superponía sobre la etiqueta PR del canvas en Chart.js; `.x-labels` de `weight-chart` usaba posicionamiento absoluto con riesgo de recorte en `320px`; y `.custom-select-trigger` tenía un `aria-label` que no contenía el nombre visible del ejercicio (WCAG 2.5.3 `label-content-name-mismatch`).
- **Mocks vacíos en el arnés:** `/workout_logs`, `/set_logs` y `/weight_logs` devolvían arreglos vacíos, impidiendo validar los gráficos reales y las tarjetas de historial.

Tras poblar el arnés con datos históricos realistas (3 sesiones completadas, 2 ejercicios con progresión de carga y 4 registros de peso corporal), refactorizar ambas rutas y sus modales usando exclusivamente tokens de `src/styles/tokens.css`, elevar todos los controles táctiles a `>= 44×44px`, alinear la alternativa textual/tabular accesible de los gráficos y eliminar todo solapamiento, la verificación estricta (`--phase=despues --strict`) certifica **44/44 combinaciones PASS: 0 scroll horizontal, 0 fallos táctiles, 0 advertencias `< 44px` y 0 violaciones `axe-core`**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 36 advertencias | **0 advertencias** | -36 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 5 violaciones | **0 violaciones** | -5 | ✅ **PASS** |
| **Gráficos a 320px y Alternativa Accesible** | Sin datos reales; badge PR solapado y etiquetas absolutas | **Contenedor `overflow: hidden`, barra PR independiente, `role="img"` + `<table class="sr-only">`** | Corregido | ✅ **PASS** |
| **Contraste AA en Dark y Light** | Back button invisible y modales con colores fijos oscuros | **100% tokenizado (`tokens.css`) en vistas, bottom sheet y modales** | Corregido | ✅ **PASS** |
| **Métricas Numéricas (`tabular-nums`)** | Parcial | **Completo en KPIs, PRs, cargas, pesos, series y volumen** | Corregido | ✅ **PASS** |
| **Skeletons (CLS < 0.1) y Safe Areas (`dvh`/`svh`)** | Parcial; FAB sin considerar bottom nav | **Skeletons acoplados, `100dvh`/`100svh`, FAB despejado sobre nav móvil** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Analítica de Progreso Responsiva y Accesible (`client-progress.component.html` & `.css`)**:
   - Se incorporó un encabezado semántico `<h1>` (`Progreso y métricas`), grid KPI adaptativo (2 columnas en móvil / 4 columnas a partir de `900px`) y grid de gráficos de 2 columnas en escritorio (`>= 1024px`).
   - Se eliminaron las animaciones en cascada con `opacity: 0` que generaban falsos fallos de contraste y parpadeo en cargas rápidas; se acotaron todos los `:hover` a `@media (hover: hover)` y se respetó `@media (prefers-reduced-motion: reduce)`.
   - Se elevaron todos los controles interactivos (`.custom-select-trigger`, `.dropdown-item`, `.metric-btn`, `.weight-add-action`, `.empty-cta` y `.fab-premium`) a `min-height: var(--touch-target-min, 44px)` con separación `>= 8px`.
   - Se corrigió el nombre accesible de `.custom-select-trigger` usando `<span class="sr-only">Ejercicio: </span>` junto al nombre visible del ejercicio para cumplir estrictamente WCAG 2.5.3 (`label-content-name-mismatch`).
   - Se despejó `.fab-premium` sobre la barra inferior móvil (`calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-4))`) y se reservó padding inferior en `.progress-screen` para que nunca tape contenido al hacer scroll.

2. **Gráficos Legibles desde 320px sin Solapes (`progress-chart.component.ts`, `weight-chart.component.ts`)**:
   - En `fc-progress-chart`, se extrajo `.chart-pr-badge` a una barra superior independiente (`.chart-meta-bar`) encima del `<canvas>` y se desactivó la etiqueta flotante duplicada en el plugin de anotación de Chart.js (manteniendo la línea punteada de referencia del PR), eliminando cualquier solapamiento con la curva.
   - En `app-weight-chart`, se reemplazó el posicionamiento absoluto de `.x-labels` por flexbox (`justify-content: space-between`) para evitar recortes laterales en `320px`.
   - Ambos gráficos exponen `role="img"` con `[attr.aria-label]` dinámico descriptivo y una tabla `<table class="sr-only">` con todos los puntos históricos para lectores de pantalla.

3. **Bottom Sheet de Registro de Peso (`weight-bottom-sheet.component.ts` & `.scss`)**:
   - Tokenización completa para contraste AA en ambos temas, nota con `font-size: var(--font-size-base)` (`16px` anti-zoom iOS) y `aria-label`, cifras en `tabular-nums`, steppers `>= 44×44px` y presentación adaptativa (bottom sheet en móvil / diálogo centrado en `>= 640px`).

4. **Historial de Entrenamientos y Modales de Edición (`workout-history.page.ts/.scss`, `history-empty-state.component.scss`, `workout-detail-modal.component.ts`, `set-editor.component.ts`)**:
   - Botón de retorno `.back-btn` elevado a `44×44px` con `<fc-icon name="arrow-left">` tokenizado (`var(--text)` sobre `var(--surface-2)`) y `aria-label="Volver"`, resolviendo la invisibilidad en modo claro.
   - Tarjetas `.hc-card` en grid responsivo (1 columna móvil / 2 columnas a partir de `768px`) con resumen numérico de 3 métricas (`Series`, `Ejercicios`, `Volumen kg`) en `tabular-nums`, skeletons sin CLS y estado vacío `.hes-cta` con contraste AA (`var(--accent)` + `var(--accent-contrast)`, `min-height: 48px`).
   - Eliminación total de colores oscuros rígidos (`white`, `#94a3b8`, `#93c5fd`, `rgba(30,41,59,1)`) en `workout-detail-modal` y `set-editor`, sustituidos por tokens semánticos de `tokens.css` y controles `>= 44×44px`.

5. **Mocks Realistas de Progreso e Historial en Arnés (`e2e/ux-audit/audit-helpers.ts`)**:
   - Se añadieron respuestas realistas para `/workout_logs` (3 sesiones completadas en `day-history-1..3` sin interferir con `day-1..7` de la Sección 3), `/set_logs` (progresión en *Press de Banca con Barra* 75→85 kg y *Press Militar Mancuernas* 20→24 kg) y `/weight_logs` (4 registros de 79.4→77.8 kg) para auditar la experiencia real con gráficos y tarjetas pobladas.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas están almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/5-progress/antes/`
  - [progress-analytics--320x568--dark.png](antes/progress-analytics--320x568--dark.png)
  - [progress-analytics--390x844--light.png](antes/progress-analytics--390x844--light.png)
  - [progress-analytics--1440x900--dark.png](antes/progress-analytics--1440x900--dark.png)
  - [progress-history--390x844--dark.png](antes/progress-history--390x844--dark.png)
  - [progress-history--390x844--light.png](antes/progress-history--390x844--light.png)
- **Después (Verificado — 44/44 PASS):** `docs/ux-audit/5-progress/despues/`
  - [progress-analytics--320x568--dark.png](despues/progress-analytics--320x568--dark.png)
  - [progress-analytics--390x844--dark.png](despues/progress-analytics--390x844--dark.png)
  - [progress-analytics--390x844--light.png](despues/progress-analytics--390x844--light.png)
  - [progress-analytics--844x390--dark.png](despues/progress-analytics--844x390--dark.png)
  - [progress-analytics--1440x900--dark.png](despues/progress-analytics--1440x900--dark.png)
  - [progress-analytics--1440x900--light.png](despues/progress-analytics--1440x900--light.png)
  - [progress-history--390x844--dark.png](despues/progress-history--390x844--dark.png)
  - [progress-history--390x844--light.png](despues/progress-history--390x844--light.png)
  - [progress-history--1440x900--dark.png](despues/progress-history--1440x900--dark.png)

---

## 5. Veredicto Final

La **Sección 5: Progreso y métricas** cumple el **100% de los criterios del Gate de Salida** sin modificar lógica de negocio, stores ni servicios. Se autoriza el cierre y avance a la **Sección 6: Chat y bandeja del coach**.
