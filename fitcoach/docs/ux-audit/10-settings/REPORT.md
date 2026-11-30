# Informe de Auditoría y Verificación — Sección 10: Invitaciones, Perfil y Ajustes

> **Estado del Gate:** ✅ **PASS COMPLETO (88/88 estricto)**  
> **Rama Git:** `ux/10-settings`  
> **Fecha:** 2026-11-27  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 10: Invitaciones, perfil y ajustes** abarca las 4 pantallas de configuración, onboarding de clientes y personalización cosmética:
1. `/coach/invite-codes` (`InviteCodesComponent`)
2. `/client/profile` (`ProfileEditComponent`)
3. `/client/profile/frames` (`FrameSelectorComponent`)
4. `/client/profile/banner` (`BannerSelectorComponent`)

La línea base (`antes`), evaluada sobre 88 combinaciones con datos sembrados realistas (códigos disponible/usado/expirado, perfil completo, marcos y banners desbloqueados y bloqueados), reveló problemas severos de ergonomía, contraste y nombres accesibles:
- **242 fallos táctiles críticos (< 24px, violación WCAG 2.2 AA 2.5.8)** y **364 advertencias comerciales (< 44px)**: botones de códigos (`21px` de alto), pestañas de categorías de marcos (`18px` de alto), pills de categorías de banner (`28px`), botones `back-btn` (`34×34px` / `36×36px`), selector de tema (`38×38px`) y botón `save-btn` (`35px`).
- **44 violaciones axe-core críticas (`button-name`)**: botones de retorno y swatches/cards sin texto discernible ni `aria-label`.
- **32 violaciones axe-core serias (`color-contrast`)**: encabezados con `background: rgba(8,10,15,0.8)` y gradientes blancos `-webkit-text-fill-color: transparent` ilegibles en tema claro, más cosméticos bloqueados con `opacity: 0.6` / `0.65` que desplomaban el contraste.
- **Estado expirado ausente en invitaciones**: `InviteCodesComponent` mostraba los códigos expirados como «Disponibles» sin distinguir fecha vencida ni anunciar la copia en `aria-live="polite"`.

Tras la refactorización integral basada al 100 % en `src/styles/tokens.css`, sin tocar stores ni servicios, la verificación estricta (`--phase=despues --strict`) certifica **88/88 PASS: 0 desbordamientos horizontales, 0 fallos críticos táctiles, 0 advertencias táctiles (< 44px) y 0 violaciones axe-core**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos | **0 fallos** | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 242 fallos | **0 fallos** | -242 | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 364 advertencias | **0 advertencias** | -364 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 44 fallos | **0 fallos** | -44 | ✅ **PASS** |
| **axe-core Violaciones Serias** | 32 fallos | **0 fallos** | -32 | ✅ **PASS** |
| **Códigos de Invitación (Monoespaciado, Estados, ARIA Live)** | Sin estado expirado ni `aria-live`; targets 21px | **Monoespaciado `tabular-nums`, Disponible/Usado/Expirado AA, `aria-live="polite"`, targets $\ge 44\text{px}$** | Corregido | ✅ **PASS** |
| **Perfil y Selector de Tema** | `back-btn` 34px, `ts-btn` 38px solo emojis, header oscuro fijo | **`role="progressbar"`, tema Claro/Sistema/Oscuro $\ge 44\text{px}$ con `aria-pressed`, `h1 → h2`** | Corregido | ✅ **PASS** |
| **Marcos y Banners (320px–1920px sin `opacity` baja)** | `opacity: 0.6/0.65`, tabs 18px/28px, texto invisible en claro | **Grids `auto-fill`, borde discontinuo + badge de alto contraste en bloqueados, `role="tablist"`** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | **36 / 36 pasando** | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | **Exitoso** | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | **0 errores** | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Códigos de Invitación (`/coach/invite-codes` — `invite-codes.component.ts`)**:
   - Estilos propios encapsulados 100 % en `tokens.css` (desacoplado de `auth.css`), tipografía monoespaciada con `tabular-nums` y `overflow-wrap: anywhere` (sin recortes a 320px).
   - Diferenciación explícita de estados **Disponible**, **Utilizado** y **Expirado** (con resumen numérico superior y contraste AA en ambos temas).
   - Botones **Copiar** y **Compartir** $\ge 44\times44\text{px}$ con `gap: 8px`, feedback visual `Copiado` y región `<p class="sr-only" aria-live="polite" role="status">` para lectores de pantalla.

2. **Perfil y Ajustes (`/client/profile` — `profile-edit.component.ts` & `.scss`)**:
   - Cabecera sticky con `var(--glass-surface)`, botón volver `44×44px` con `aria-label`, barra de XP con `role="progressbar"` (`aria-valuenow/min/max`) y cifras `tabular-nums`.
   - Selector de tema visual **Claro / Sistema / Oscuro** accesible (`role="group"`, `aria-pressed`, objetivos $\ge 44\times44\text{px}$ con `gap: 8px`), tarjetas de navegación semánticas (`<a>`) y botón `Cerrar sesión` con alto contraste AA.

3. **Selector de Marcos (`/client/profile/frames` — `frame-selector.component.ts`)**:
   - Eliminada la altura fija `100vh` y el gradiente transparente en `<h1>`; sustituido por `min-height: 100dvh; min-height: 100svh;` y tokens semánticos.
   - Pestañas de categoría accesibles (`role="tablist"`, `role="tab"`, `aria-selected`, flechas de teclado) con altura $\ge 44\text{px}$.
   - Grid adaptable `repeat(auto-fill, minmax(136px, 1fr))` y marcos bloqueados diferenciados por superficie `--bg-subtle` + borde discontinuo (sin `opacity` baja).

4. **Selector de Banner (`/client/profile/banner` — `banner-selector.component.ts` & `.scss`)**:
   - Eliminados los colores hardcodeados y `opacity: 0.6` en swatches/patrones bloqueados; sustituidos por borde discontinuo y badge de candado de alto contraste sobre fondo oscuro semitransparente (`rgba(8,10,15,0.78)` + `#fff`).
   - Swatches ($\ge 48\times48\text{px}$) y tarjetas de textura ($\ge 56\times56\text{px}$) con `aria-label` descriptivo y `aria-pressed`; vista previa en vivo limpia sin solapamientos y CSS compactado muy por debajo del presupuesto de 10 kB.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas (88 antes + 88 después) están almacenadas en `docs/ux-audit/10-settings/antes/` y `docs/ux-audit/10-settings/despues/`:
- [coach-invite-codes--390x844--dark.png](despues/coach-invite-codes--390x844--dark.png) · [light](despues/coach-invite-codes--390x844--light.png)
- [client-profile-edit--390x844--dark.png](despues/client-profile-edit--390x844--dark.png) · [light](despues/client-profile-edit--390x844--light.png)
- [client-frame-selector--390x844--dark.png](despues/client-frame-selector--390x844--dark.png) · [light](despues/client-frame-selector--390x844--light.png)
- [client-banner-selector--390x844--dark.png](despues/client-banner-selector--390x844--dark.png) · [light](despues/client-banner-selector--390x844--light.png)
