# Auditoría UX/UI — 9-ROUTINE-BUILDER (ANTES)

> **Generado:** 2026-11-24T11:50:30.789Z
> **Fase:** `antes`
> **Total de combinaciones (Ruta x Viewport x Tema):** 22

## 📊 Resumen de Métricas Gate
| Criterio | Estado | Hallazgos |
|---|---|---|
| **Desbordamiento horizontal** | ✅ PASS | 0 combinaciones con scrollWidth > innerWidth |
| **Objetivos táctiles (< 24px WCAG)** | ❌ FAIL | 114 elementos interactivos violan WCAG 2.2 AA (2.5.8) |
| **Objetivos táctiles (< 44px Comercial)** | ⚠️ WARN | 238 elementos bajo estándar táctil comercial |
| **Accesibilidad (axe-core Crítico)** | ❌ FAIL | 22 violaciones críticas |
| **Accesibilidad (axe-core Serio)** | ❌ FAIL | 30 violaciones serias |

## 📸 Detalle por Ruta y Viewport
### ❌ FAIL `routine-builder-editor` @ `320x568` [Tema: dark]
- **Captura:** [routine-builder-editor--320x568--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--320x568--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (292x36px); `select#routine-goal` (292x36px); `input#routine-lib-search` (292x36px)
- **axe-core:** Críticos: 1, Serios: 0
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children
### ❌ FAIL `routine-builder-editor` @ `320x568` [Tema: light]
- **Captura:** [routine-builder-editor--320x568--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--320x568--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (292x36px); `select#routine-goal` (292x36px); `input#routine-lib-search` (292x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `routine-builder-editor` @ `360x640` [Tema: dark]
- **Captura:** [routine-builder-editor--360x640--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--360x640--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (332x36px); `select#routine-goal` (332x36px); `input#routine-lib-search` (332x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `360x640` [Tema: light]
- **Captura:** [routine-builder-editor--360x640--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--360x640--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (332x36px); `select#routine-goal` (332x36px); `input#routine-lib-search` (332x36px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `390x844` [Tema: dark]
- **Captura:** [routine-builder-editor--390x844--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--390x844--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (362x36px); `select#routine-goal` (362x36px); `input#routine-lib-search` (362x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `390x844` [Tema: light]
- **Captura:** [routine-builder-editor--390x844--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--390x844--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (362x36px); `select#routine-goal` (362x36px); `input#routine-lib-search` (362x36px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `390x844-text-200` [Tema: dark | text-200]
- **Captura:** [routine-builder-editor--390x844--dark--text-200.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--390x844--dark--text-200.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (362x36px); `select#routine-goal` (362x36px); `input#routine-lib-search` (362x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `390x844-reduced-motion` [Tema: dark | reduced-motion]
- **Captura:** [routine-builder-editor--390x844--dark--reduced-motion.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--390x844--dark--reduced-motion.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (362x36px); `select#routine-goal` (362x36px); `input#routine-lib-search` (362x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `430x932` [Tema: dark]
- **Captura:** [routine-builder-editor--430x932--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--430x932--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (402x36px); `select#routine-goal` (402x36px); `input#routine-lib-search` (402x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `430x932` [Tema: light]
- **Captura:** [routine-builder-editor--430x932--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--430x932--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (402x36px); `select#routine-goal` (402x36px); `input#routine-lib-search` (402x36px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `844x390` [Tema: dark]
- **Captura:** [routine-builder-editor--844x390--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--844x390--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (231x36px); `select#routine-goal` (231x36px); `input#routine-lib-search` (231x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `844x390` [Tema: light]
- **Captura:** [routine-builder-editor--844x390--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--844x390--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (231x36px); `select#routine-goal` (231x36px); `input#routine-lib-search` (231x36px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `768x1024` [Tema: dark]
- **Captura:** [routine-builder-editor--768x1024--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--768x1024--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (500x36px); `select#routine-goal` (500x36px); `input#routine-lib-search` (500x36px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `768x1024` [Tema: light]
- **Captura:** [routine-builder-editor--768x1024--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--768x1024--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 3, Advertencias: 17
  - Fallos muestra: `input#routine-name` (500x36px); `select#routine-goal` (500x36px); `input#routine-lib-search` (500x36px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1024x768` [Tema: dark]
- **Captura:** [routine-builder-editor--1024x768--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1024x768--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1024x768` [Tema: light]
- **Captura:** [routine-builder-editor--1024x768--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1024x768--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1280x800` [Tema: dark]
- **Captura:** [routine-builder-editor--1280x800--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1280x800--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1280x800` [Tema: light]
- **Captura:** [routine-builder-editor--1280x800--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1280x800--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1440x900` [Tema: dark]
- **Captura:** [routine-builder-editor--1440x900--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1440x900--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1440x900` [Tema: light]
- **Captura:** [routine-builder-editor--1440x900--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1440x900--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1920x1080` [Tema: dark]
- **Captura:** [routine-builder-editor--1920x1080--dark.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1920x1080--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 1
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] target-size: All touch targets must be 24px large, or leave sufficient space
### ❌ FAIL `routine-builder-editor` @ `1920x1080` [Tema: light]
- **Captura:** [routine-builder-editor--1920x1080--light.png](docs/ux-audit/9-routine-builder/antes/routine-builder-editor--1920x1080--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 9, Advertencias: 0
  - Fallos muestra: `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px); `button.remove-day-btn` (22x30px)
- **axe-core:** Críticos: 1, Serios: 2
  - Problemas: [critical] aria-required-children: Certain ARIA roles must contain particular children; [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds; [serious] target-size: All touch targets must be 24px large, or leave sufficient space