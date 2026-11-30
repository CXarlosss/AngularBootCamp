# Informe de Auditoría y Verificación — Sección 4: Home / Dashboard del Cliente

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/4-client-dashboard`  
> **Fecha:** 2026-11-24  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 4: Home / Dashboard del cliente** (`/client/dashboard`) concentra la experiencia principal de bienvenida del atleta: cabecera con saludo contextual, banner personalizable de perfil (`app-profile-banner`), rutina activa con acción primaria hacia el entrenamiento del día, tarjeta de rango y experiencia (`app-rank-card`), y acceso rápido al historial de sesiones.

En la línea base (`antes`), la auditoría automatizada y la inspección visual de capturas en móvil (`320x568`, `390x844`), landscape (`844x390`) y escritorio (`1440x900`) en ambos temas detectaron fallos de producto relevantes:
- **91 advertencias táctiles (< 44px):** los botones de días de rutina (`button.day-chip.interactive`) medían `42px` de altura en móvil, por debajo del estándar comercial de `44px`.
- **11 violaciones serias en `axe-core` (`label-content-name-mismatch`):** el atributo `aria-label` de `.day-chip.next` incluía dos puntos adicionales que rompían la coincidencia exacta con el texto visible (WCAG 2.5.3 Label in Name).
- **Solapamiento severo en banner móvil (`320x568`, `390x844`):** el botón `.banner-edit-btn` (`Personalizar`) posicionado en `bottom: 32px; right: 36px;` se superponía directamente sobre el nombre del atleta y el badge de rango.
- **Contraste ilegible en tema claro:** en `app-profile-banner`, el texto usaba `color: var(--text)` (oscuro en tema claro) sobre el fondo oscuro del banner; en `app-rank-card`, subtítulos, pistas y desglose de XP usaban `rgba(255, 255, 255, 0.3–0.4)` (invisibles sobre superficie clara); y en `.btn-start` el texto empleaba `var(--text)` sobre el verde acento.
- **Jerarquía de acción primaria y densidad en escritorio:** el CTA principal (`Continuar entrenamiento`) quedaba enterrado por debajo del pliegue en móvil (tras banner, rango, historial y los 7 días de rutina); en escritorio (`1440x900`) el layout permanecía en 1 sola columna muy estirada, el logotipo `FitCoach` aparecía duplicado junto al sidebar, y `.hc-card` sufría un parpadeo de fondo al cambiar de tema por `transition: all 0.3s`.
- **Estado vacío sin CTA y datos de rango en `NaN%`:** `.empty-card` carecía de llamada a la acción y el mock de `athlete_ranks` en el arnés no coincidía con las columnas de `RankService`.

Tras la reestructuración del dashboard con grid responsivo de 2 columnas en escritorio (`>= 960px`), la elevación del CTA primario único (`Continuar entrenamiento`) por encima del pliegue en móvil, el reposicionamiento sin solapes de `Personalizar`, la migración completa a `tokens.css` y la corrección de contraste AA/AAA en ambos temas, la verificación estricta Playwright (`--phase=despues --strict`) certifica **22/22 combinaciones PASS: 0 desbordamientos horizontales, 0 fallos táctiles, 0 advertencias `< 44px` y 0 violaciones axe-core**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 91 advertencias | **0 advertencias** | -91 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 11 violaciones | **0 violaciones** | -11 | ✅ **PASS** |
| **Contraste AA en Dark y Light** | Banner, `rank-card` y CTA ilegibles en claro | **100% tokenizado con contraste AA/AAA** | Corregido | ✅ **PASS** |
| **Sin Solapes (Banner / Nav / Sidebar)** | `Personalizar` tapaba rango y nombre en móvil | **Esquina superior derecha con franja reservada** | Corregido | ✅ **PASS** |
| **Acción Primaria Única en Zona del Pulgar** | Enterrada bajo 4 bloques | **Visible sobre el pliegue en 320px–1920px** | Corregido | ✅ **PASS** |
| **Métricas Numéricas (`tabular-nums`)** | Parcial | **Completo en XP, progreso `0/7`, ejercicios e historial** | Corregido | ✅ **PASS** |
| **Skeletons (CLS < 0.1) y Estado Vacío con CTA** | Inline styles; vacío sin CTA | **Geometría acoplada + CTA a `/client/chat`** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Jerarquía de Producto y Acción Primaria Única (`client-dashboard.component.ts` & `.css`)**:
   - Se introdujo un encabezado semántico `<h1>` con el saludo contextual (`Buenos días, Atleta`) y se ocultó el logotipo redundante `.header-logo` a partir de `768px` (donde el sidebar ya muestra la marca FitCoach).
   - Se estructuró `.dash-grid`: en móvil/tablet (`< 960px`) prioriza la tarjeta de **Rutina Activa** inmediatamente bajo el banner con el botón primario único (`Continuar entrenamiento`, `min-height: 48px`, `var(--accent)` + `var(--accent-contrast)`) visible sobre el pliegue; en escritorio (`>= 960px`) despliega un grid balanceado de 2 columnas (`minmax(0, 1.35fr) minmax(0, 1fr)`) con Rutina a la izquierda y Rango + Historial a la derecha.
   - Se elevaron todos los `.day-chip` a `min-height: var(--touch-target-min, 44px)` con `gap: var(--touch-target-gap, 8px)` y se eliminó el `[attr.aria-label]` discordante para cumplir WCAG 2.5.3 (`label-content-name-mismatch`: 0 violaciones).
   - Se añadió CTA accionable en el estado vacío (`.empty-cta` hacia `/client/chat`) y skeletons con dimensiones equivalentes al contenido real para evitar saltos de layout (CLS < 0.1).

2. **Banner de Perfil sin Solapes y Legible en Ambos Temas (`profile-banner.component.ts`)**:
   - Se reservó una franja superior en `.profile-banner.lg` (`padding-top: calc(var(--touch-target-min, 44px) + var(--space-5))`) y se reubicó `.banner-edit-btn` (`Personalizar`) en `top: var(--space-3); right: var(--space-3);`, garantizando cero solapes con avatar, nombre, rango o XP en cualquier resolución (incluido `320px` y texto al 200%).
   - Se fijó el primer plano del banner a `var(--accent-contrast)` (`#ffffff`) sobre su gradiente oscuro para preservar contraste AA/AAA también en tema claro.

3. **Tarjeta de Rango Accesible y Tokenizada (`rank-card.component.ts` & `.scss`)**:
   - Convertida de `<div routerLink>` a enlace semántico `<a class="rank-card" routerLink="/client/rank">` con `:focus-visible`, `role="progressbar"` en la barra de XP y `tabular-nums` en todas las métricas.
   - Eliminados los colores rígidos `rgba(255, 255, 255, 0.3–0.4)` y `[style.color]="fr.rank.color"` en textos, sustituidos por `--surface`, `--surface-2`, `--border`, `--text`, `--text-muted`, `--text-subtle` y `--badge-accent-*` para lectura nítida en modo claro y oscuro.

4. **Tarjeta de Historial y Rendimiento de Transiciones (`client-dashboard.component.css`)**:
   - Se eliminó `transition: all` y el token inexistente `--glass-bg` en `.hc-card`, usando `var(--surface)`, `var(--border)` y `var(--badge-accent-bg/text)` en `.hc-icon-wrap` (corrigiendo el color azul de hipervínculo en el icono y el parpadeo en cambios de tema).
   - Todos los estados `:hover` están acotados a `@media (hover: hover)` y se respeta `@media (prefers-reduced-motion: reduce)`.

5. **Mock Exacto de Rango en Arnés (`e2e/ux-audit/audit-helpers.ts`)**:
   - Se alineó el payload mock de `/athlete_ranks` al esquema real de `RankService` (`xp_total`, `rank_level`, `days_xp`, `sets_xp`, `progress_xp`), evitando `NaN%` y permitiendo auditar valores reales (`Legionario II`, `53% en Div. II`, `1.450 XP`).

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas se encuentran almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/4-client-dashboard/antes/`
  - [client-dashboard-screen--320x568--dark.png](antes/client-dashboard-screen--320x568--dark.png)
  - [client-dashboard-screen--390x844--dark.png](antes/client-dashboard-screen--390x844--dark.png)
  - [client-dashboard-screen--390x844--light.png](antes/client-dashboard-screen--390x844--light.png)
  - [client-dashboard-screen--844x390--dark.png](antes/client-dashboard-screen--844x390--dark.png)
  - [client-dashboard-screen--1440x900--dark.png](antes/client-dashboard-screen--1440x900--dark.png)
  - [client-dashboard-screen--1440x900--light.png](antes/client-dashboard-screen--1440x900--light.png)
- **Después (Verificado):** `docs/ux-audit/4-client-dashboard/despues/`
  - [client-dashboard-screen--320x568--dark.png](despues/client-dashboard-screen--320x568--dark.png)
  - [client-dashboard-screen--390x844--dark.png](despues/client-dashboard-screen--390x844--dark.png)
  - [client-dashboard-screen--390x844--light.png](despues/client-dashboard-screen--390x844--light.png)
  - [client-dashboard-screen--844x390--dark.png](despues/client-dashboard-screen--844x390--dark.png)
  - [client-dashboard-screen--1440x900--dark.png](despues/client-dashboard-screen--1440x900--dark.png)
  - [client-dashboard-screen--1440x900--light.png](despues/client-dashboard-screen--1440x900--light.png)
  - [client-dashboard-screen--390x844--dark--text-200.png](despues/client-dashboard-screen--390x844--dark--text-200.png)
  - [client-dashboard-screen--390x844--dark--reduced-motion.png](despues/client-dashboard-screen--390x844--dark--reduced-motion.png)

---

## 5. Veredicto Final

La **Sección 4: Home / Dashboard del cliente** cumple el **100% de los criterios del Gate de Salida** sin modificar lógica de negocio, stores ni servicios. Se autoriza el cierre y avance a la **Sección 5: Progreso y métricas**.
