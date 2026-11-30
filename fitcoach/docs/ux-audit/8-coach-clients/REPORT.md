# Informe de Auditoría y Verificación — Sección 8: Coach: Lista y Detalle de Cliente

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/8-coach-clients`  
> **Fecha:** 2026-11-24  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 8: Coach: lista y detalle de cliente** (`/coach/clients` y `/coach/clients/:clientId`) concentra la gestión operativa del entrenador sobre su cartera de atletas: listado filtrable con accesos rápidos a ficha, rutinas y chat, y la vista completa de detalle del cliente con cabecera contextual y 5 pestañas (`Resumen`, `Progreso`, `Fotos`, `Historial`, `Identidad`).

En la línea base (`antes`), la auditoría automatizada sobre las 44 combinaciones (2 rutas × 10 viewports × 2 temas + `text-200` y `reduced-motion`) y la inspección visual detectaron problemas críticos:
- **10 violaciones serias en `axe-core` (`color-contrast`):** en tema claro sobre `/coach/clients`, `.clients-page` forzaba `background: #0f1117`, volviendo completamente invisible el título `Mis clientes` (`var(--text)` oscuro sobre fondo oscuro) y rompiendo el contraste del botón `.btn-invite` (`color: var(--text)` sobre verde acento).
- **14 advertencias táctiles (`< 44px`):** `a.btn-invite` medía `128.9×35.5px` en móvil/tablet.
- **Carencia de buscador y flujo roto en el listado:** no existía buscador ni botón de limpiar búsqueda, y pulsar una tarjeta de cliente llevaba al constructor de rutinas en vez de a su ficha `/coach/clients/:clientId`.
- **Topbar aplastado y recortado a `320px` en `/coach/clients/:clientId`:** el avatar se deformaba, el botón de chat quedaba cortado fuera del borde derecho, faltaba `<h1>` y la barra de pestañas carecía de semántica `role="tablist"` / `aria-selected` y navegación por teclado.
- **Colores fijos oscuros y controles `< 44px` en subcomponentes de pestañas:** `client-summary` usaba `#E74C3C` fijo, y `client-progress`, `client-history`, `client-photos` y `client-identity-view` contenían numerosos `#1a1a1a`, `#444`, `#666`, `#888`, `color: white` y selectores/botones por debajo de `44px`.

Tras migrar completamente el listado, la ficha de detalle y sus 5 subcomponentes a `src/styles/tokens.css`, incorporar el buscador `16px` con botón limpiar `44×44px`, tarjetas táctiles con accesos a Ficha/Rutina/Chat, topbar sin recortes desde `320px`, `role="tablist"` con navegación por flechas, `tabular-nums` en todas las cifras y grid 4-col KPI en escritorio, la verificación estricta (`--phase=despues --strict`) certifica **44/44 combinaciones PASS: 0 desbordamientos horizontales, 0 fallos táctiles, 0 advertencias `< 44px` y 0 violaciones `axe-core`**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos (con recorte de topbar a 320px) | **0 fallos y 0 recortes** | Corregido | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 14 advertencias | **0 advertencias** | -14 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 10 violaciones | **0 violaciones** | -10 | ✅ **PASS** |
| **Contraste AA en Dark y Light** | Fondo `#0f1117` fijo en claro + colores rígidos en pestañas | **100% `tokens.css` en listado, ficha y 5 pestañas** | Corregido | ✅ **PASS** |
| **Buscador `>= 16px` y Tarjetas Táctiles** | Sin buscador; CTA `35.5px` | **Input `16px`, limpiar `44×44px`, tarjetas con Ficha/Rutina/Chat `44px`, estado vacío con CTA** | Corregido | ✅ **PASS** |
| **Detalle Cliente (`tablist`, `tabular-nums`, Desktop Grid)** | Sin `<h1>` ni `tablist`; topbar aplastado | **`<h1>`, `role="tablist"` con flechas, retorno `44×44px`, KPIs 4-col desktop + `tabular-nums`** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Listado de Clientes del Coach (`/coach/clients`: `coach-clients.component.ts`)**:
   - Eliminado el fondo oscuro rígido `#0f1117`; migrado íntegramente a `--bg`, `--surface`, `--surface-2`, `--border` y `--accent`/`--accent-contrast`.
   - Añadido buscador reactivo con `signal` (`searchQuery`) y `computed` (`filteredClients`), input `font-size: var(--input-font-size, 1rem)` (`16px` anti-zoom iOS), `min-height: 48px` y botón limpiar `44×44px`.
   - Transformado en tarjetas táctiles (1 columna en `< 640px`, 2 en `>= 640px`, 3 en `>= 1120px`): cabecera enlazada directamente a `/coach/clients/:clientId` con badge `Activo` AA y barra inferior con 3 acciones `>= 44px` (`Ficha`, `Rutina`, `Chat`) separadas `>= 8px`.
   - Estado vacío sin clientes con CTA hacia `/coach/invite-codes`, estado vacío de búsqueda con botón de reinicio y skeletons de carga sin CLS.

2. **Ficha de Detalle del Cliente (`/coach/clients/:clientId`: `client-detail.component.ts`)**:
   - Cabecera sticky adaptativa desde `320px` sin recortes: botón de retorno `44×44px` a `/coach/clients`, título `<h1>`, rutina activa y badge de estado AA, más botones rápidos `44×44px` hacia Constructor de Rutinas y Chat.
   - Pestañas refactorizadas a `role="tablist"` / `role="tab"` / `role="tabpanel"` con `aria-selected`, `aria-controls`, `tabindex` roving y navegación por teclado (`ArrowLeft` / `ArrowRight`).
   - Conservada intacta la función exportada `computeClientInitials` (7/7 tests unitarios en verde) y `ChangeDetectionStrategy.OnPush`.

3. **Subcomponentes de Pestañas (`client-summary`, `client-progress`, `client-history`, `client-photos`, `client-identity-view`)**:
   - En `client-summary`: grid KPI de 2 columnas en móvil y 4 columnas en escritorio (`>= 1024px`), paneles secundarios en 2 columnas (evolución de peso + actividad semanal y mejores marcas), `tabular-nums` en todas las cifras y sustitución de `#E74C3C` por `--badge-danger-*` / `--danger-text`.
   - En `client-progress`, `client-history`, `client-photos` y `client-identity-view`: eliminación completa de colores oscuros rígidos (`#1a1a1a`, `#444`, `#666`, `#888`, `white`), elevación de controles y selectores a `>= 44px` / `16px`, `role="progressbar"` en hito de identidad y respeto a `@media (hover: hover)` y `@media (prefers-reduced-motion: reduce)`.

4. **Mocks de Coach en Arnés (`e2e/ux-audit/audit-helpers.ts`)**:
   - Añadido mock de `/client_routines` (`Torso Power & Hypertrophy`), `/completed_days` específico para `role === 'coach'` (18 sesiones en 6 semanas → 60% adherencia, racha 3, semana activa) y `created_at` en `/set_logs` para evitar `NaN` en `Hace X d`.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas están almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/8-coach-clients/antes/`
  - [coach-clients-list--320x568--dark.png](antes/coach-clients-list--320x568--dark.png)
  - [coach-clients-list--390x844--light.png](antes/coach-clients-list--390x844--light.png)
  - [coach-clients-list--1440x900--light.png](antes/coach-clients-list--1440x900--light.png)
  - [coach-client-detail--320x568--dark.png](antes/coach-client-detail--320x568--dark.png)
  - [coach-client-detail--1440x900--light.png](antes/coach-client-detail--1440x900--light.png)
- **Después (Verificado — 44/44 PASS):** `docs/ux-audit/8-coach-clients/despues/`
  - [coach-clients-list--320x568--dark.png](despues/coach-clients-list--320x568--dark.png)
  - [coach-clients-list--390x844--light.png](despues/coach-clients-list--390x844--light.png)
  - [coach-clients-list--1440x900--dark.png](despues/coach-clients-list--1440x900--dark.png)
  - [coach-clients-list--1440x900--light.png](despues/coach-clients-list--1440x900--light.png)
  - [coach-client-detail--320x568--dark.png](despues/coach-client-detail--320x568--dark.png)
  - [coach-client-detail--390x844--light.png](despues/coach-client-detail--390x844--light.png)
  - [coach-client-detail--1440x900--dark.png](despues/coach-client-detail--1440x900--dark.png)
  - [coach-client-detail--1440x900--light.png](despues/coach-client-detail--1440x900--light.png)

---

## 5. Veredicto Final

La **Sección 8: Coach: lista y detalle de cliente** cumple el **100% de los criterios del Gate de Salida** sin modificar lógica de negocio, stores ni servicios. Se autoriza el cierre y avance a la **Sección 9: Constructor de rutinas**.

