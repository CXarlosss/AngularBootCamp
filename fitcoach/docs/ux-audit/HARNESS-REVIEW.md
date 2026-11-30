# Revisión Técnica del Arnés de Auditoría UX/UI (`e2e/ux-audit/`)

> **Fecha:** 2026-11-27  
> **Alcance:** Auditoría integral de `audit-helpers.ts`, `audit.spec.ts`, `sections.config.ts`, `viewports.ts`, `runner.js` y `playwright.config.ts` antes del cierre global 11/11.

---

## 1. Arquitectura y Cobertura del Arnés

El arnés se ejecuta con Playwright (`@playwright/test`) sobre Chromium headless contra el servidor local de FitCoach (`http://localhost:4200`), evaluando determinísticamente cada ruta en:
- **10 viewports obligatorios** (`viewports.ts`): `320×568`, `360×640`, `390×844`, `430×932`, `844×390` (landscape móvil), `768×1024`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`.
- **2 temas por viewport:** `dark` y `light` (sincronizados en `document.documentElement` y `document.body`).
- **2 escenarios adicionales** en `390×844 [dark]`: `text-200` (`documentElement.style.fontSize = '200%'`) y `reduced-motion` (`prefers-reduced-motion: reduce`).
- **Total estándar:** **22 combinaciones por ruta** (24 rutas configuradas en 11 secciones = **528 combinaciones base**, más 96 casos de estrés `empty` / `extreme`).

---

## 2. Reglas de `axe-core` Activadas y Desactivadas

- **Configuración exacta** (`audit-helpers.ts:857-858`):
  ```ts
  new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
  ```
- **Reglas desactivadas explícitamente (`.disableRules()`):** **0 (ninguna)**. No se silencia ninguna regla individual de WCAG 2.0/2.1/2.2 A ni AA.
- **Reglas fuera de los tags seleccionados y su justificación:**
  | Categoría / Impacto | Estado en `--strict` | Justificación |
  |---|---|---|
  | `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` — impacto `critical` y `serious` | **Bloqueante (0 tolerancia)** | Estándar legal y comercial WCAG 2.2 AA (contraste 4.5:1 / 3:1, nombres accesibles, ARIA válido, target-size 24px, labels, foco). |
  | Impactos `moderate` y `minor` dentro de los tags WCAG | Registrados en JSON/MD, no bloqueantes | Reportados para higiene incremental; muchos corresponden a heurísticas no normativas de landmarks o sugerencias menores. |
  | `best-practice` (ej. `region`, `landmark-one-main`) | No incluido en `.withTags()` | Las reglas `best-practice` de axe no son criterios normativos WCAG; no obstante, durante las secciones 1–10 se corrigieron manualmente los landmarks duplicados (`<main>` anidado) y la jerarquía `h1 → h2 → h3`. |
  | `wcag2aaa` (contraste 7:1) | No incluido en `.withTags()` | El objetivo del producto es WCAG 2.2 AA (4.5:1 normal, 3:1 grande/UI), aunque los tokens de texto principal (`--text`, `--text-muted`) alcanzan AAA (> 9.6:1). |

---

## 3. Exclusiones y Umbrales del Arnés (con Justificación)

### 3.1 Desbordamiento Horizontal (`checkHorizontalOverflow`)
| Exclusión / Umbral | Valor | Justificación |
|---|---|---|
| Tolerancia de subpíxel | `scrollWidth > innerWidth + 1` (`1px`) | Evita falsos positivos por redondeo fraccional de CSS Grid / `clamp()` / transforms en Blink/Chromium. |
| Elementos invisibles | `display: none`, `visibility: hidden`, `opacity: 0` | Elementos no visibles para el usuario no generan scroll percibido ni recorte real. |
| Contenedores con scroll horizontal intencional | Descendientes de elementos con `overflow-x: auto \| scroll` | Permite tablas anchas o tiras horizontales explícitamente diseñadas para hacer scroll interno sin marcar sus hijos como desbordamiento de página. El contenedor padre sí se evalúa contra `innerWidth`. |
| Límite de reporte | `.slice(0, 10)` elementos ofensores | Mantiene manejable el tamaño de `*-audit-results.json`; el booleano `hasOverflow` siempre refleja el estado real completo. |

### 3.2 Objetivos Táctiles (`checkTouchTargets`)
| Exclusión / Umbral | Valor | Justificación |
|---|---|---|
| Umbral crítico (WCAG 2.2 AA 2.5.8) | `< 24×24px` (`FAIL_CRITICAL`) | Criterio obligatorio en todos los viewports (`320px–1920px`); bloquea `--strict`. |
| Umbral comercial móvil | `< 44×44px` (`WARNING_TOUCH`) | Aplicado en `isMobileViewport` (`320px`, `360px`, `390px`, `430px`, `844×390`, `768×1024`), alineado con Apple HIG (44pt) y Material (48dp). Aunque `--strict` exige `criticalTouchCount === 0`, en las 11 secciones se cerró el gate con **0 advertencias `< 44px`** también. |
| Selectores auditados | `button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="switch"], fc-icon[role="button"]` | Cubre controles nativos y personalizados ARIA. |
| Exclusión de visibilidad y **hallazgo detectado en esta revisión** | `display: none`, `visibility: hidden`, `opacity: 0`, `rect <= 0` y anteriormente `offsetParent === null` | **Hallazgo corregido:** en Chromium, elementos `position: fixed` (como `.bottom-nav` o `.complete-banner`) tienen `offsetParent === null`. En el endurecimiento global se sustituye por `(el.offsetParent === null && style.position !== 'fixed')` para garantizar que la navegación fija y los banners flotantes nunca queden excluidos de la auditoría táctil. |
| Límite de reporte | `.slice(0, 20)` incidencias | Evita explosión de logs en líneas base con cientos de fallos; el fallo estricto se dispara con ≥ 1 incidencia crítica. |

### 3.3 Escenarios Extra (`text-200`, `reduced-motion`) y Estrés (`AUDIT_STRESS=true`)
- **Hallazgo detectado en esta revisión (`audit.spec.ts:178-218`):** En la versión inicial del arnés, el bloque `if (process.env.AUDIT_STRICT === 'true') { expect(...) }` solo se ejecutaba en la matriz estándar (líneas 165–170) y no lanzaba `expect` en los tests de `text-200` y `reduced-motion` (solo registraba `passedGate`).
- **Corrección aplicada en el cierre global:** Se añade la aserción estricta también en `text-200` y `reduced-motion`, y se incorpora el modo de estrés (`--stress` / `AUDIT_STRESS=true`) con fixtures extremos: nombres de 40+ caracteres, emojis Unicode, cifras numéricas grandes (`999.999 XP`, `12.450 kg`), estado vacío (`0` elementos) y listas masivas (`200` elementos).

### 3.4 Tiempos, Red y Entorno (`playwright.config.ts` & `audit-helpers.ts`)
| Parámetro | Valor | Justificación |
|---|---|---|
| `workers` / `retries` | `1` / `0` | Ejecución determinista y sin enmascarar inestabilidades (flakiness) mediante reintentos silenciosos. |
| `deviceScaleFactor` | `1` | Estandariza capturas y mediciones en CSS px consistentes entre máquinas Windows/Linux/CI. |
| Interceptación `**/rest/v1/**` | Mocks deterministas en `setupDevAuth` | Garantiza datos estables (7 días de rutina, hilos de chat, clientes, códigos de invitación, rangos y plantillas) sin depender de red externa ni tocar Supabase de producción. |
| Limitación conocida | Sin prueba de red real ni teclado virtual nativo OS | Los teclados virtuales de iOS Safari / Android Chrome, notches físicos y VoiceOver/TalkBack reales requieren verificación manual en dispositivo físico (documentada en la checklist manual de `SUMMARY.md`). |

---

## 4. Auditoría de Alcance Git (`main...<rama>`)

Verificación ejecutada sobre todas las ramas de sección para comprobar que no se modificó lógica de negocio (`src/app/state`), servicios/guards (`src/app/core`) ni migraciones (`supabase`):

| Ruta protegida | Resultado global | Detalle / Excepciones |
|---|---|---|
| `src/app/state/**` | ✅ **0 archivos tocados** | Ningún store NgRx Signal modificado en las 11 secciones. |
| `supabase/**` | ✅ **0 archivos tocados** | Ninguna migración, RPC ni política RLS modificada. |
| `src/app/core/**` | ⚠️ **1 excepción de presentación** | `fitcoach/src/app/core/components/notification-bell/notification-bell.component.ts` (modificado en `ux/1-shell` y heredado por las ramas siguientes). Es un componente puramente visual de cabecera (campana de notificaciones del shell) alojado históricamente bajo `core/components/`; solo se actualizaron su template/estilos táctiles (`44×44px`) y contraste AA, sin tocar servicios, auth, guards ni modelos. |

*(Nota: en el repositorio de trabajo existen archivos locales sin confirmar previos al overhaul —como `src/app/core/auth/auth.service.ts`, `src/app/core/services/chat.service.ts`, `src/app/state/chat.store.ts` y `supabase/migrations/sprint8_*`— que nunca fueron incluidos en ningún commit de las ramas `ux/*`.)*

