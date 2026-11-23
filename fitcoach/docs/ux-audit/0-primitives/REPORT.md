# Informe de Auditoría y Verificación — Sección 0: Primitivas y Tokens

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/0-primitives`  
> **Fecha:** 2026-11-23  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 0: Primitivas y Tokens** establece la base atómica del Design System de FitCoach. En la línea base se detectaron **22 violaciones serias de contraste en axe-core** y **103 advertencias de objetivos táctiles menores a 44px** en móvil (botones secundarios con altura de solo 31px y enlaces de navegación). Tras la refactorización mediante tokens formales, la suite de verificación estricta Playwright (`--phase=despues --strict`) arrojó **0 violaciones de accesibilidad, 0 desbordamientos horizontales y 0 dianas táctiles bajo el estándar comercial**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (toda la matriz) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 103 advertencias | **0 advertencias** | -103 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 22 violaciones | **0 violaciones** | -22 | ✅ **PASS** |
| **Contraste AA en ambos temas** | Fallo en badges/chips | **Cumple $\ge 4.5:1$ en Dark y Light** | +100% | ✅ **PASS** |
| **Inputs font-size $\ge 16$px (Anti-zoom iOS)** | 14px (`0.875rem`) | **16px (`1rem`)** | Corregido | ✅ **PASS** |
| **Hover solo bajo `(hover: hover)`** | No | **Sí, encapsulado** | Corregido | ✅ **PASS** |
| **Respeto a `prefers-reduced-motion`** | Parcial | **Total (animaciones colapsadas a 0.01ms)** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y Arquitectónicas

1. **Ampliación de `src/styles/tokens.css`**:
   - Se crearon los tokens táctiles: `--touch-target-min: 44px`, `--touch-target-compact: 40px`, `--touch-target-strict-min: 24px` y `--touch-target-gap: var(--space-2)`.
   - Se introdujo escala tipográfica fluida con `clamp()` (`--font-size-fluid-4xl`, `--font-size-fluid-3xl`, `--font-size-fluid-2xl`, etc.) para adaptación continua entre 320px y 1920px.
   - Se estandarizó `--input-min-height: 48px` y `--input-font-size: 1rem` (16px exactos para anular el auto-zoom nativo en iOS Safari).
   - Se definieron tokens de focus visible: `--focus-ring-color`, `--focus-ring-width: 2px`, `--focus-ring-offset: 2px` y `--focus-ring-shadow`.
   - Paleta de chips y badges semánticos con contraste auditado ($\ge 6.5:1$ en tema claro y $\ge 6.8:1$ en tema oscuro).

2. **Componente de Botón (`fc-button.css` & `FcButtonDirective`)**:
   - Altura mínima base unificada a `min-height: var(--touch-target-min, 44px)` y `min-width: var(--touch-target-min, 44px)`.
   - Modificadores `:hover` migrados bajo `@media (hover: hover)` para eliminar efectos "sticky hover" en pantallas táctiles móviles.
   - Enfoque `:focus-visible` con anillo accesible de alto contraste sin depender de outlines nativos del navegador.
   - Microinteracción de hundimiento físico `:active` con `transform: scale(0.97)` con transición spring.

3. **Formularios y Controles (`styles.css` & `auth.css`)**:
   - Selectores `input`, `select`, `textarea` y `.fc-input` forzados a tamaño de fuente $\ge 16$px y altura táctil $\ge 48$px.
   - Estados de foco accesibles conectados con los tokens `--focus-ring-*`.

4. **Tarjetas (`fc-card.component.css`)**:
   - Espaciado interior adaptativo con `padding: clamp(var(--space-3, 12px), 2.5vw, var(--space-4, 16px))`.
   - Transiciones de hover encapsuladas bajo `@media (hover: hover)`.

5. **Skeletons Accesibles (`skeleton.component.ts`)**:
   - Regla `@media (prefers-reduced-motion: reduce)` que sustituye la animación infinita de brillo (`shimmer`) por un fondo estático sutil, respetando WCAG 2.3.3.

6. **Skip Link (`styles.css`)**:
   - Corrección de dimensiones: `min-height: var(--touch-target-min, 44px)` con flex centrado para eliminar advertencia táctil por padding asimétrico.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas se encuentran almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/0-primitives/antes/`
  - [primitives-controls--320x568--dark.png](antes/primitives-controls--320x568--dark.png)
  - [primitives-controls--390x844--dark.png](antes/primitives-controls--390x844--dark.png)
  - [primitives-gamification-cards--390x844--light.png](antes/primitives-gamification-cards--390x844--light.png)
- **Después (Verificado):** `docs/ux-audit/0-primitives/despues/`
  - [primitives-controls--320x568--dark.png](despues/primitives-controls--320x568--dark.png)
  - [primitives-controls--390x844--dark.png](despues/primitives-controls--390x844--dark.png)
  - [primitives-gamification-cards--390x844--light.png](despues/primitives-gamification-cards--390x844--light.png)
  - [primitives-controls--390x844--dark--text-200.png](despues/primitives-controls--390x844--dark--text-200.png)
  - [primitives-controls--390x844--dark--reduced-motion.png](despues/primitives-controls--390x844--dark--reduced-motion.png)

---

## 5. Veredicto Final

La **Sección 0: Primitivas y Tokens** cumple el **100% de los criterios del Gate de Salida**. Se autoriza el cierre y avance a la **Sección 1: App shell y navegación**.
