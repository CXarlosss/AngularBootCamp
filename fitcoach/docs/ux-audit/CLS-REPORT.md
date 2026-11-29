# Informe de Estabilidad Visual (CLS) — Bloque 1 (`main` vs `ux/integration`)

> **Gate obligatorio:** Mediana de CLS $\le 0.1000$ en **todas** las rutas principales (mediana de 5 pasadas de Mobile Lighthouse 13.6.0 sobre build de producción servido en estático).  
> **Resultado:** 🟢 **PASS 9 / 9 rutas** en `ux/integration` (`allPassCls: true`) frente a **7 / 9** (`allPassCls: false`) en `main`.  
> **Artefactos JSON:** [cls-lighthouse-main.json](cls-lighthouse-main.json) · [cls-lighthouse-integration.json](cls-lighthouse-integration.json)

---

## 1. Elementos Causantes Extraídos del JSON de Lighthouse (Diagnóstico Pre-Corrección)

Mediante los audits `layout-shifts` y `cls-culprits-insight` de Lighthouse 13.6.0 (confirmados con `PerformanceObserver` `layout-shift` a `412×823`), se identificaron exactamente los nodos responsables:

### 1.1 `/client/workout` (CLS inicial en `ux/integration`: `0.1400`)
| Nodo / Selector | Desplazamiento observado | Score CLS | Causa raíz |
|---|---|---:|---|
| `main#main-content > fc-today-workout > div.workout-screen > div.workout-content` | `top: 112.59px → 83.00px` (`-29.59px`) | `0.1400` | En `.workout-header`, `.title-row` tenía `flex-wrap: wrap` combinando `<h1 class="workout-title">` (`"ENTRENAMIENTO"`, `154px`) y `.sync-status-indicator` (`114px`), desbordando el ancho disponible (`264px`) y saltando a 2 líneas. Al hidratar `todayDay().label` (`"DÍA 1: TORSO"`, `114px`), `.sync-status-indicator` saltaba `+120.45px` en horizontal y `-29.59px` en vertical, encogiendo `.workout-header` y arrastrando todo `div.workout-content`. |
| `div.sync-status-indicator` | `x: 72 → 192.45`, `y: 45.59 → 16.00` | *(mismo evento)* | Salto de línea en `.title-row` tras cambiar el ancho del título. |
| `p.workout-progress` / `div.overall-ring` | `y: 77.59 → 48.00` / `y: 31.80 → 17.00` | *(mismo evento)* | Reajuste vertical de `.workout-header`. |

### 1.2 `/client/profile` (CLS inicial en `ux/integration`: `0.1178`)
| Nodo / Selector | Desplazamiento observado | Score CLS | Causa raíz |
|---|---|---:|---|
| `app-profile-edit > div.client-dash > div.profile-scroll > fc-card.profile-card` (+ `h2.section-lbl`, `nav.nav-cards`, `div.logout-wrap`) | `top: 81.00px → 202.59px` y `194.50px → 316.09px` (**`+121.59px`**) | `0.1170` | `@if (profile(); as p)` no reservaba ningún contenedor antes de resolver `profileSvc.load()`. Al hidratar el perfil, `<div class="banner-wrap"><app-profile-banner>` se inyectaba encima de las tarjetas empujando toda la página `+121.59px` hacia abajo (`105.6px` de banner + `16px` de `gap`). |
| `fc-card.profile-card > div.fc-card-content > div.xp-container > p.xp-next` y `span` de XP | `x: 369.2 → 334.7` (`width: 19px → 54px`) | `0.0008` | Sin fallback numérico (`?? 0`) antes de cargar `rankSvc`, el texto pasaba de `" XP"` a `"1,450 XP"` desplazando el borde izquierdo del span alineado a la derecha. |

---

## 2. Correcciones Aplicadas

1. **Fuente precargada + `@font-face` fallback calibrado (`src/index.html`, `src/styles/tokens.css`):**
   - Precarga ya activa de `/fonts/outfit-variable.woff2` (`rel="preload" as="font" crossorigin`).
   - Añadido `@font-face { font-family: 'Outfit Fallback'; src: local('Arial'), local('Roboto'), local('Segoe UI'); size-adjust: 100.5%; ascent-override: 99%; descent-override: 26%; line-gap-override: 0%; }` e integrado en `--font-sans`.
2. **Hueco reservado y esqueleto equivalente en `/client/profile` (`profile-edit.component.ts/.scss`, `profile-banner.component.ts`, `avatar-frame.component.ts`):**
   - Contenedor `.banner-wrap` siempre renderizado con `min-height: 106px` y `.banner-skeleton` (`min-height: 106px`, misma geometría que `.profile-banner.md`) mientras `profile()` carga.
   - `aspect-ratio: 1 / 1` y atributos explícitos `width`/`height` en las imágenes de avatar de `ProfileBannerComponent` y `AvatarFrameComponent`.
   - Valores por defecto `?? 0`, `min-height` en `.xp-header` / `.xp-next` y `min-width: 84px; text-align: right` en `.xp-total-lbl`.
3. **Cabecera estable y esqueleto proporcional en `/client/workout` (`today-workout.component.ts/.css`):**
   - Separación de `<h1 class="workout-title">` (fila superior) y `.title-row` con `.workout-progress` + `.sync-status-indicator` (fila inferior con `min-height: 24px`) + `min-height: 84px` en `.workout-header`.
   - Esqueleto de carga alineado con la geometría de `.workout-layout` (bloque principal `320px` + 2 tarjetas de ejercicio).

---

## 3. Resultados Comparativos — Mediana de 5 Pasadas (`main` vs `ux/integration`)

| Ruta Principal | `main` Mediana CLS (Máx) | `ux/integration` Mediana CLS (Máx) | Δ CLS | `main` Mediana A11y | `ux/integration` Mediana A11y | `main` Mediana Perf | `ux/integration` Mediana Perf | Gate CLS $\le 0.1$ |
|---|---:|---:|---:|:---:|:---:|:---:|:---:|:---:|
| `/auth/login` | `0.0000` (`0.0000`) | **`0.0000`** (`0.0000`) | `0.0000` | `98` | **`98`** | `100` | `97` | 🟢 PASS |
| `/client/dashboard` | `0.0000` (`0.1866`) | **`0.0000`** (`0.0000`) | `0.0000` (pico `-0.1866`) | `96` | **`100`** | `90` | **`94`** | 🟢 PASS |
| `/client/workout` | `0.1462` (`0.1462`) | **`0.0000`** (`0.0000`) | **`-0.1462` (-100%)** | `95` | **`100`** | `92` | `92` | 🟢 PASS |
| `/client/progress` | `0.0000` (`0.0000`) | **`0.0000`** (`0.0000`) | `0.0000` | `96` | **`100`** | `91` | **`93`** | 🟢 PASS |
| `/client/chat` | `0.0000` (`0.0000`) | **`0.0000`** (`0.0000`) | `0.0000` | `96` | **`100`** | `96` | **`97`** | 🟢 PASS |
| `/client/rank` | `0.0000` (`0.0000`) | **`0.0000`** (`0.0000`) | `0.0000` | `95` | **`100`** | `95` | `95` | 🟢 PASS |
| `/client/profile` | `0.1513` (`0.1513`) | **`0.0006`** (`0.0006`) | **`-0.1507` (-99.6%)** | `96` | **`100`** | `89` | **`95`** | 🟢 PASS |
| `/coach/clients` | `0.0000` (`0.0000`) | **`0.0000`** (`0.0000`) | `0.0000` | `95` | **`100`** | `99` | `98` | 🟢 PASS |
| `/coach/routine-builder` | `0.0000` (`0.0000`) | **`0.0375`** (`0.0375`) | `+0.0375` | `91` | **`100`** | `99` | `94` | 🟢 PASS |

*(Todas las pasadas verificaron `finalPathConsistent: true` — sin redirecciones a `/auth/login`.)*

