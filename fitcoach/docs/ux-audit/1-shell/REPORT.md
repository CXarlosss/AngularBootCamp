# Informe de Auditoría y Verificación — Sección 1: App Shell y Navegación

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/1-shell`  
> **Fecha:** 2026-11-23  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 1: App Shell y Navegación** comprende los contenedores estructurales de la aplicación (`/client/dashboard`, `/coach/dashboard`, `/offline`), las barras de navegación (`sidebar` de escritorio, `bottom-nav` móvil), la cabecera, los avisos PWA (`app-pwa-prompt`) y el indicador de estado sin conexión (`app-offline-indicator`).

En la línea base (`antes`), la sección presentaba:
- **Ausencia crítica de navegación móvil para el entrenador (< 768px):** el sidebar de escritorio se comprimía en una barra superior horizontal de 52px con overflow horizontal y enlaces de solo 32px de altura táctil, dejando al coach sin una navegación comercial en la zona del pulgar.
- **22 violaciones serias de contraste en axe-core:** enlaces activos del sidebar del cliente en ambos temas y las iniciales del perfil del entrenador (`#9FE1CB` sobre verde acento).
- **92 advertencias de objetivos táctiles menores a 44px:** campana de notificaciones (40x40px), enlaces de navegación del entrenador (32px y 38px), botones de acción rápida en offline fallback (42px) y botones de edición en el banner del cliente (36px).

Tras la implementación de la navegación móvil del coach, la armonización con tokens de navegación activa, el cálculo dinámico de safe areas con `dvh/svh` y la elevación de objetivos táctiles a $\ge 44\text{px}$, la suite de verificación estricta Playwright (`--phase=despues --strict`) certifica **0 violaciones de accesibilidad, 0 desbordamientos horizontales y 0 advertencias táctiles en toda la matriz de viewports y temas (66 combinaciones evaluadas)**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (toda la matriz) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 92 advertencias | **0 advertencias** | -92 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 22 violaciones | **0 violaciones** | -22 | ✅ **PASS** |
| **Contraste AA en ambos temas** | Fallo en links activos y avatar coach | **Cumple $\ge 6.5:1$ en Dark y Light** | Corregido | ✅ **PASS** |
| **Navegación Móvil Coach (< 768px)** | Inaccesible (scroll horizontal 52px) | **Bottom Nav comercial + Header móvil** | +100% | ✅ **PASS** |
| **Safe Areas (`env(safe-area-inset-*)`)** | Sin soporte en shell de coach | **Total (Header, Bottom Nav, Main, PWA)** | Corregido | ✅ **PASS** |
| **Landmarks y ARIA diferenciados** | Etiquetas duplicadas o genéricas | **Labels explícitos (escritorio vs móvil)** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Tokens de Navegación Activa y Shell (`src/styles/tokens.css`)**:
   - Se crearon variables dedicadas para garantizar ratios de contraste $\ge 6.5:1$ en ambos temas:
     - Tema Oscuro: `--nav-active-bg: rgba(16, 185, 129, 0.14)` y `--nav-active-text: #34D399` (ratio 6.8:1 sobre glass surface).
     - Tema Claro: `--nav-active-bg: rgba(15, 110, 86, 0.1)` y `--nav-active-text: #065f46` (ratio 6.5:1 sobre fondo claro).
   - Se estandarizó la altura de navegación móvil: `--nav-height-mobile: 72px`.

2. **Navegación Móvil del Entrenador (`fc-coach-layout` & `coach-dashboard.component.css`)**:
   - Se diseñó un layout dual responsivo:
     - **Móvil (< 768px):** Header superior (`.coach-mobile-header`) con logotipo FitCoach y campana de notificaciones accesible (`app-notification-bell`), integrando `env(safe-area-inset-top)`. Barra inferior fija (`.coach-bottom-nav`) con dianas `fcButton variant="nav"` (Dashboard, Clientes, Rutinas, Mensajes con contador unread), feedback háptico (`navigator.vibrate`) y padding para `env(safe-area-inset-bottom)`.
     - **Escritorio (≥ 768px):** Sidebar vertical (`width: 240px`) con logotipo, acceso rápido a campana, enlaces completos con altura táctil $\ge 44\text{px}$ y tarjeta de perfil inferior.
   - Área central (`.dash-main`) adaptada con `padding-bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-4, 16px))` en móvil, garantizando que el scroll llegue al final sin solapamiento de la barra inferior.
   - Eliminadas las reglas conflictivas y duplicadas con `!important` en `coach-dashboard.component.css`.

3. **Shell del Cliente (`fc-client-layout` & `client-layout.component.ts`)**:
   - Corrección de contraste en enlaces activos usando `--nav-active-bg` y `--nav-active-text`.
   - Ajuste de safe areas en `.bottom-nav` y `.content-area`.
   - Diferenciación semántica de landmarks: `<nav aria-label="Navegación principal escritorio">` y `<nav aria-label="Navegación principal móvil">`.
   - Corrección de avatar iniciales en sidebar: fondo `var(--accent)` y texto `var(--accent-contrast, #ffffff)`.

4. **Campana de Notificaciones (`app-notification-bell`)**:
   - Botón disparador `.bell-btn` elevado a `44x44px` con `min-width: var(--touch-target-min)` y `min-height: var(--touch-target-min)`.
   - Enfoque accesible con anillo de foco de alto impacto.

5. **Pantalla Sin Conexión (`app-offline-fallback`)**:
   - Botones `.btn-primary` y `.btn-secondary` adaptados con altura mínima de 44px, centrados mediante flexbox y tokens del design system.

6. **Aviso PWA e Indicador Offline (`app-pwa-prompt` & `app-offline-indicator`)**:
   - El banner PWA flotante calcula su posición inferior mediante `bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + 12px)` en móvil, despejando la navegación inferior.
   - Botones de acción y cierre con diana mínima de 44x44px y `:focus-visible`.
   - El indicador de sincronización / sin conexión respeta `env(safe-area-inset-top)`.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas se encuentran almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/1-shell/antes/`
  - [coach-shell--390x844--dark.png](antes/coach-shell--390x844--dark.png)
  - [coach-shell--390x844--light.png](antes/coach-shell--390x844--light.png)
  - [client-shell--390x844--dark.png](antes/client-shell--390x844--dark.png)
  - [offline-fallback--390x844--dark.png](antes/offline-fallback--390x844--dark.png)
- **Después (Verificado):** `docs/ux-audit/1-shell/despues/`
  - [coach-shell--390x844--dark.png](despues/coach-shell--390x844--dark.png)
  - [coach-shell--390x844--light.png](despues/coach-shell--390x844--light.png)
  - [client-shell--390x844--dark.png](despues/client-shell--390x844--dark.png)
  - [offline-fallback--390x844--dark.png](despues/offline-fallback--390x844--dark.png)
  - [coach-shell--390x844--dark--text-200.png](despues/coach-shell--390x844--dark--text-200.png)
  - [coach-shell--390x844--dark--reduced-motion.png](despues/coach-shell--390x844--dark--reduced-motion.png)

---

## 5. Veredicto Final

La **Sección 1: App Shell y Navegación** cumple el **100% de los criterios del Gate de Salida**. Se autoriza el cierre y avance a la **Sección 2: Auth y Onboarding**.
