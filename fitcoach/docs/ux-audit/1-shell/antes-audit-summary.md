# Auditoría UX/UI — 1-SHELL (ANTES)

> **Generado:** 2026-11-23T10:35:20.051Z
> **Fase:** `antes`
> **Total de combinaciones (Ruta x Viewport x Tema):** 66

## 📊 Resumen de Métricas Gate
| Criterio | Estado | Hallazgos |
|---|---|---|
| **Desbordamiento horizontal** | ✅ PASS | 0 combinaciones con scrollWidth > innerWidth |
| **Objetivos táctiles (< 24px WCAG)** | ✅ PASS | 0 elementos interactivos violan WCAG 2.2 AA (2.5.8) |
| **Objetivos táctiles (< 44px Comercial)** | ⚠️ WARN | 92 elementos bajo estándar táctil comercial |
| **Accesibilidad (axe-core Crítico)** | ✅ PASS | 0 violaciones críticas |
| **Accesibilidad (axe-core Serio)** | ❌ FAIL | 22 violaciones serias |

## 📸 Detalle por Ruta y Viewport
### ✅ PASS `client-shell` @ `320x568` [Tema: dark]
- **Captura:** [client-shell--320x568--dark.png](docs/ux-audit/1-shell/antes/client-shell--320x568--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `320x568` [Tema: light]
- **Captura:** [client-shell--320x568--light.png](docs/ux-audit/1-shell/antes/client-shell--320x568--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `360x640` [Tema: dark]
- **Captura:** [client-shell--360x640--dark.png](docs/ux-audit/1-shell/antes/client-shell--360x640--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `360x640` [Tema: light]
- **Captura:** [client-shell--360x640--light.png](docs/ux-audit/1-shell/antes/client-shell--360x640--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `390x844` [Tema: dark]
- **Captura:** [client-shell--390x844--dark.png](docs/ux-audit/1-shell/antes/client-shell--390x844--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `390x844` [Tema: light]
- **Captura:** [client-shell--390x844--light.png](docs/ux-audit/1-shell/antes/client-shell--390x844--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `390x844-text-200` [Tema: dark | text-200]
- **Captura:** [client-shell--390x844--dark--text-200.png](docs/ux-audit/1-shell/antes/client-shell--390x844--dark--text-200.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `390x844-reduced-motion` [Tema: dark | reduced-motion]
- **Captura:** [client-shell--390x844--dark--reduced-motion.png](docs/ux-audit/1-shell/antes/client-shell--390x844--dark--reduced-motion.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `430x932` [Tema: dark]
- **Captura:** [client-shell--430x932--dark.png](docs/ux-audit/1-shell/antes/client-shell--430x932--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `client-shell` @ `430x932` [Tema: light]
- **Captura:** [client-shell--430x932--light.png](docs/ux-audit/1-shell/antes/client-shell--430x932--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 0
### ❌ FAIL `client-shell` @ `844x390` [Tema: dark]
- **Captura:** [client-shell--844x390--dark.png](docs/ux-audit/1-shell/antes/client-shell--844x390--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `844x390` [Tema: light]
- **Captura:** [client-shell--844x390--light.png](docs/ux-audit/1-shell/antes/client-shell--844x390--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `768x1024` [Tema: dark]
- **Captura:** [client-shell--768x1024--dark.png](docs/ux-audit/1-shell/antes/client-shell--768x1024--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `768x1024` [Tema: light]
- **Captura:** [client-shell--768x1024--light.png](docs/ux-audit/1-shell/antes/client-shell--768x1024--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `a.cd-edit-btn.banner-edit-btn` (115.7x36.1px)
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1024x768` [Tema: dark]
- **Captura:** [client-shell--1024x768--dark.png](docs/ux-audit/1-shell/antes/client-shell--1024x768--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1024x768` [Tema: light]
- **Captura:** [client-shell--1024x768--light.png](docs/ux-audit/1-shell/antes/client-shell--1024x768--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1280x800` [Tema: dark]
- **Captura:** [client-shell--1280x800--dark.png](docs/ux-audit/1-shell/antes/client-shell--1280x800--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1280x800` [Tema: light]
- **Captura:** [client-shell--1280x800--light.png](docs/ux-audit/1-shell/antes/client-shell--1280x800--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1440x900` [Tema: dark]
- **Captura:** [client-shell--1440x900--dark.png](docs/ux-audit/1-shell/antes/client-shell--1440x900--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1440x900` [Tema: light]
- **Captura:** [client-shell--1440x900--light.png](docs/ux-audit/1-shell/antes/client-shell--1440x900--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1920x1080` [Tema: dark]
- **Captura:** [client-shell--1920x1080--dark.png](docs/ux-audit/1-shell/antes/client-shell--1920x1080--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `client-shell` @ `1920x1080` [Tema: light]
- **Captura:** [client-shell--1920x1080--light.png](docs/ux-audit/1-shell/antes/client-shell--1920x1080--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ✅ PASS `coach-shell` @ `320x568` [Tema: dark]
- **Captura:** [coach-shell--320x568--dark.png](docs/ux-audit/1-shell/antes/coach-shell--320x568--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `320x568` [Tema: light]
- **Captura:** [coach-shell--320x568--light.png](docs/ux-audit/1-shell/antes/coach-shell--320x568--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `360x640` [Tema: dark]
- **Captura:** [coach-shell--360x640--dark.png](docs/ux-audit/1-shell/antes/coach-shell--360x640--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `360x640` [Tema: light]
- **Captura:** [coach-shell--360x640--light.png](docs/ux-audit/1-shell/antes/coach-shell--360x640--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `390x844` [Tema: dark]
- **Captura:** [coach-shell--390x844--dark.png](docs/ux-audit/1-shell/antes/coach-shell--390x844--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `390x844` [Tema: light]
- **Captura:** [coach-shell--390x844--light.png](docs/ux-audit/1-shell/antes/coach-shell--390x844--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `390x844-text-200` [Tema: dark | text-200]
- **Captura:** [coach-shell--390x844--dark--text-200.png](docs/ux-audit/1-shell/antes/coach-shell--390x844--dark--text-200.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.bell-btn` (40x40px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `390x844-reduced-motion` [Tema: dark | reduced-motion]
- **Captura:** [coach-shell--390x844--dark--reduced-motion.png](docs/ux-audit/1-shell/antes/coach-shell--390x844--dark--reduced-motion.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `430x932` [Tema: dark]
- **Captura:** [coach-shell--430x932--dark.png](docs/ux-audit/1-shell/antes/coach-shell--430x932--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `430x932` [Tema: light]
- **Captura:** [coach-shell--430x932--light.png](docs/ux-audit/1-shell/antes/coach-shell--430x932--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ❌ FAIL `coach-shell` @ `844x390` [Tema: dark]
- **Captura:** [coach-shell--844x390--dark.png](docs/ux-audit/1-shell/antes/coach-shell--844x390--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (183x38px); `a.nav-item` (183x38px)
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `844x390` [Tema: light]
- **Captura:** [coach-shell--844x390--light.png](docs/ux-audit/1-shell/antes/coach-shell--844x390--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (183x38px); `a.nav-item` (183x38px)
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ✅ PASS `coach-shell` @ `768x1024` [Tema: dark]
- **Captura:** [coach-shell--768x1024--dark.png](docs/ux-audit/1-shell/antes/coach-shell--768x1024--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `coach-shell` @ `768x1024` [Tema: light]
- **Captura:** [coach-shell--768x1024--light.png](docs/ux-audit/1-shell/antes/coach-shell--768x1024--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 5
  - Fallos muestra: `button.bell-btn` (40x40px); `a.nav-item.active` (108x32px); `a.nav-item` (90.3x32px)
- **axe-core:** Críticos: 0, Serios: 0
### ❌ FAIL `coach-shell` @ `1024x768` [Tema: dark]
- **Captura:** [coach-shell--1024x768--dark.png](docs/ux-audit/1-shell/antes/coach-shell--1024x768--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1024x768` [Tema: light]
- **Captura:** [coach-shell--1024x768--light.png](docs/ux-audit/1-shell/antes/coach-shell--1024x768--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1280x800` [Tema: dark]
- **Captura:** [coach-shell--1280x800--dark.png](docs/ux-audit/1-shell/antes/coach-shell--1280x800--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1280x800` [Tema: light]
- **Captura:** [coach-shell--1280x800--light.png](docs/ux-audit/1-shell/antes/coach-shell--1280x800--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1440x900` [Tema: dark]
- **Captura:** [coach-shell--1440x900--dark.png](docs/ux-audit/1-shell/antes/coach-shell--1440x900--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1440x900` [Tema: light]
- **Captura:** [coach-shell--1440x900--light.png](docs/ux-audit/1-shell/antes/coach-shell--1440x900--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1920x1080` [Tema: dark]
- **Captura:** [coach-shell--1920x1080--dark.png](docs/ux-audit/1-shell/antes/coach-shell--1920x1080--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ❌ FAIL `coach-shell` @ `1920x1080` [Tema: light]
- **Captura:** [coach-shell--1920x1080--light.png](docs/ux-audit/1-shell/antes/coach-shell--1920x1080--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 1
  - Problemas: [serious] color-contrast: Elements must meet minimum color contrast ratio thresholds
### ✅ PASS `offline-fallback` @ `320x568` [Tema: dark]
- **Captura:** [offline-fallback--320x568--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--320x568--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (222x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `320x568` [Tema: light]
- **Captura:** [offline-fallback--320x568--light.png](docs/ux-audit/1-shell/antes/offline-fallback--320x568--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (222x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `360x640` [Tema: dark]
- **Captura:** [offline-fallback--360x640--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--360x640--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (262x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `360x640` [Tema: light]
- **Captura:** [offline-fallback--360x640--light.png](docs/ux-audit/1-shell/antes/offline-fallback--360x640--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (262x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `390x844` [Tema: dark]
- **Captura:** [offline-fallback--390x844--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--390x844--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (292x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `390x844` [Tema: light]
- **Captura:** [offline-fallback--390x844--light.png](docs/ux-audit/1-shell/antes/offline-fallback--390x844--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (292x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `390x844-text-200` [Tema: dark | text-200]
- **Captura:** [offline-fallback--390x844--dark--text-200.png](docs/ux-audit/1-shell/antes/offline-fallback--390x844--dark--text-200.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (292x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `390x844-reduced-motion` [Tema: dark | reduced-motion]
- **Captura:** [offline-fallback--390x844--dark--reduced-motion.png](docs/ux-audit/1-shell/antes/offline-fallback--390x844--dark--reduced-motion.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (292x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `430x932` [Tema: dark]
- **Captura:** [offline-fallback--430x932--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--430x932--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (332x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `430x932` [Tema: light]
- **Captura:** [offline-fallback--430x932--light.png](docs/ux-audit/1-shell/antes/offline-fallback--430x932--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (332x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `844x390` [Tema: dark]
- **Captura:** [offline-fallback--844x390--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--844x390--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (390x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `844x390` [Tema: light]
- **Captura:** [offline-fallback--844x390--light.png](docs/ux-audit/1-shell/antes/offline-fallback--844x390--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (390x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `768x1024` [Tema: dark]
- **Captura:** [offline-fallback--768x1024--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--768x1024--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (390x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `768x1024` [Tema: light]
- **Captura:** [offline-fallback--768x1024--light.png](docs/ux-audit/1-shell/antes/offline-fallback--768x1024--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 1
  - Fallos muestra: `button.btn-secondary` (390x42px)
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1024x768` [Tema: dark]
- **Captura:** [offline-fallback--1024x768--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--1024x768--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1024x768` [Tema: light]
- **Captura:** [offline-fallback--1024x768--light.png](docs/ux-audit/1-shell/antes/offline-fallback--1024x768--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1280x800` [Tema: dark]
- **Captura:** [offline-fallback--1280x800--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--1280x800--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1280x800` [Tema: light]
- **Captura:** [offline-fallback--1280x800--light.png](docs/ux-audit/1-shell/antes/offline-fallback--1280x800--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1440x900` [Tema: dark]
- **Captura:** [offline-fallback--1440x900--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--1440x900--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1440x900` [Tema: light]
- **Captura:** [offline-fallback--1440x900--light.png](docs/ux-audit/1-shell/antes/offline-fallback--1440x900--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1920x1080` [Tema: dark]
- **Captura:** [offline-fallback--1920x1080--dark.png](docs/ux-audit/1-shell/antes/offline-fallback--1920x1080--dark.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0
### ✅ PASS `offline-fallback` @ `1920x1080` [Tema: light]
- **Captura:** [offline-fallback--1920x1080--light.png](docs/ux-audit/1-shell/antes/offline-fallback--1920x1080--light.png)
- **Scroll Horizontal:** ✅ OK
- **Touch targets:** Críticos: 0, Advertencias: 0
- **axe-core:** Críticos: 0, Serios: 0