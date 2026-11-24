# Informe de Auditoría y Verificación — Sección 9: Constructor de Rutinas

> **Estado del Gate:** ✅ **PASS COMPLETO (22/22 estricto)**  
> **Rama Git:** `ux/9-routine-builder`  
> **Fecha:** 2026-11-24  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 9: Constructor de rutinas** (`/coach/routine-builder`) es la herramienta central de diseño de programas del entrenador, cubriendo la configuración de nombre/objetivo, carga de plantillas guardadas, gestión de múltiples días, configuración de ejercicios (series, repeticiones, peso objetivo, descanso, notas técnicas, reordenación y eliminación), catálogo de ejercicios y modal de asignación a atletas (`fc-assign-modal`).

La línea base (`antes`), auditada sobre una rutina realista sembrada con 3 días y 3 ejercicios configurados, reveló fallos críticos de accesibilidad, pérdida de funcionalidad en móvil y problemas graves de contraste y ergonomía:
- **114 fallos táctiles críticos (< 24px, violación WCAG 2.2 AA 2.5.8)** y **238 advertencias comerciales (< 44px)**: botones stepper de `24×26px`, botón de eliminar día de `22×30px`, chips de biblioteca de ~`22px` de alto, inputs de `36px` (`font-size: 13px !important` que dispara auto-zoom en iOS) y botón `Añadir` de `36px`.
- **22 violaciones axe-core críticas (`aria-required-children`)**: `div.days-tabs[role="tablist"]` contenía envoltorios `div.day-tab-wrap`, botones `remove-day-btn` y `add-day` en lugar de únicamente elementos `role="tab"`.
- **30 violaciones axe-core serias (`color-contrast` y `target-size`)**: bordes codificados en `rgba(255,255,255,0.08)` invisibles en tema claro, botón primario con color `#9FE1CB` sin contraste AA y `<main>` anidado dentro del `<main>` del shell.
- **Pérdida severa de funcionalidad en móvil y landscape**: `.ex-field`, `.ex-notes` y `.unit` tenían `display: none` en `<= 768px` (ocultando reps, peso objetivo y notas en móvil), `.builder-sidebar` quedaba recortado con `max-height: 220px`, y en landscape `844×390` la fila horizontal rígida cortaba el nombre del ejercicio y la columna de descanso.
- **Modal de asignación sin encapsulado de estilos**: `AssignModalComponent` dependía de clases definidas en el CSS del padre, que quedaban bloqueadas por el encapsulado de vista de Angular.

Tras la refactorización integral basada al 100 % en `src/styles/tokens.css`, sin tocar `RoutineStore`, `RoutineService` ni lógica de negocio, la auditoría estricta (`--phase=despues --strict`) certifica **22/22 PASS: 0 desbordamientos horizontales, 0 fallos táctiles críticos, 0 advertencias táctiles (< 44px) y 0 violaciones axe-core**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos | **0 fallos** | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 114 fallos | **0 fallos** | -114 | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 238 advertencias | **0 advertencias** | -238 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 22 fallos | **0 fallos** | -22 | ✅ **PASS** |
| **axe-core Violaciones Serias** | 30 fallos | **0 fallos** | -30 | ✅ **PASS** |
| **Contraste AA en Dark y Light** | Bordes blancos invisibles y CTA `#9FE1CB` | **100 % tokenizado con contraste AA/AAA** | Corregido | ✅ **PASS** |
| **Sin Ocultar Contenido en Móvil** | Reps, peso y notas con `display: none` | **100 % de campos visibles de 320px a 1920px** | Corregido | ✅ **PASS** |
| **Reordenación Accesible sin Solo Drag & Drop** | Sin controles de ordenación | **Botones Subir/Bajar ($\ge 44\times44\text{px}$) en cada tarjeta** | Añadido | ✅ **PASS** |
| **Inputs Móviles ($\ge 16\text{px}$, `inputmode`, `tabular-nums`)** | Inputs a `13px !important` | **Todos `16px`, `inputmode="decimal"/"search"`, `tabular-nums`** | Corregido | ✅ **PASS** |
| **Modales y Catálogo Responsivos** | `fc-assign-modal` sin estilos propios | **Bottom sheet móvil (`85dvh` + safe areas) / diálogo escritorio con focus trap y retorno de foco** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | **36 / 36 pasando** | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | **Exitoso** | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | **0 errores** | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Tarjetas de Ejercicio Estructuradas con Container Queries (`exercise-row.component.ts` & `.css`)**:
   - Eliminadas por completo las reglas `display: none` en móvil: todos los parámetros del ejercicio (Series, Reps, Peso objetivo en kg, Descanso y Nota técnica) permanecen visibles y editables en todo el rango `320px–1920px`.
   - Cabecera clara con índice `tabular-nums`, nombre completo sin truncar (`overflow-wrap: anywhere`) y controles táctiles $\ge 44\times44\text{px}$ con separación $\ge 8\text{px}$ para **Subir**, **Bajar** (conectados al método existente `store.reorderExercises`) y **Eliminar**.
   - Retícula adaptable mediante `container-type: inline-size`: 1 columna en contenedores estrechos (`< 340px`, protegiendo `320px` y `text-200`), 2×2 en móvil/landscape (`340px–679px`) y 4 columnas de alta densidad en escritorio (`>= 680px`).

2. **Selector de Días Accesible WAI-ARIA (`routine-builder.component.ts` & `.css`)**:
   - Se corrigió la violación crítica `aria-required-children` dejando exclusivamente botones `role="tab"` dentro de `role="tablist"`, con navegación por teclado (`ArrowLeft`, `ArrowRight`, `Home`, `End`) en cada pestaña, `aria-selected`, `aria-controls` y panel vinculado `role="tabpanel"`.
   - El botón `+ Añadir día` se movió fuera del `tablist` en `.days-bar`, y `Eliminar día` se reubicó en la cabecera del día activo con objetivo táctil $\ge 44\times48\text{px}$, evitando cierres accidentales.

3. **Arquitectura Responsiva Escritorio vs Móvil + Catálogo en Bottom Sheet**:
   - En escritorio (`>= 1100px`), layout de 2 columnas con panel izquierdo sticky (`300px`) que agrupa detalles del programa, selector de plantillas guardadas (`store.templates()`) y biblioteca rápida inline, y columna derecha (`1fr`) dedicada al editor de días y ejercicios.
   - En móvil/tablet (`< 1100px`), flujo vertical limpio con `min-height: 100dvh; min-height: 100svh;` y compensación inferior para `--nav-height-mobile` + `env(safe-area-inset-bottom)`, más botón `Explorar biblioteca de ejercicios` que despliega un bottom sheet accesible (`85dvh`, safe areas, `Escape`, focus trap y retorno de foco).
   - Cabecera superior con jerarquía `h1` → `h2` → `h3`, eliminación de `<main>` anidado y una acción primaria clara (`Guardar y asignar`) diferenciada de la acción secundaria (`Guardar plantilla`).

4. **Encapsulado y Accesibilidad del Modal de Asignación (`assign-modal.component.ts`)**:
   - Estilos propios 100 % basados en `tokens.css` (bottom sheet en `< 640px`, diálogo centrado en `>= 640px`), focus trap en teclado (`Tab`/`Shift+Tab`), cierre con `Escape` y retorno de foco al botón disparador al cerrar.

5. **Sembrado Realista en Arnés de Auditoría (`e2e/ux-audit/audit-helpers.ts` & `audit.spec.ts`)**:
   - Se enriqueció el mock de `/routines` con plantillas completas (`routine_days` y `routine_exercises`) y se añadió `seedRouteInteractiveState` para auditar el constructor poblado con 3 días y 3 ejercicios reales en ambos temas y todos los viewports.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas se encuentran almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/9-routine-builder/antes/`
  - [routine-builder-editor--320x568--dark.png](antes/routine-builder-editor--320x568--dark.png)
  - [routine-builder-editor--390x844--dark.png](antes/routine-builder-editor--390x844--dark.png)
  - [routine-builder-editor--390x844--light.png](antes/routine-builder-editor--390x844--light.png)
  - [routine-builder-editor--844x390--dark.png](antes/routine-builder-editor--844x390--dark.png)
  - [routine-builder-editor--1440x900--dark.png](antes/routine-builder-editor--1440x900--dark.png)
  - [routine-builder-editor--1440x900--light.png](antes/routine-builder-editor--1440x900--light.png)
- **Después (Verificado):** `docs/ux-audit/9-routine-builder/despues/`
  - [routine-builder-editor--320x568--dark.png](despues/routine-builder-editor--320x568--dark.png)
  - [routine-builder-editor--390x844--dark.png](despues/routine-builder-editor--390x844--dark.png)
  - [routine-builder-editor--390x844--light.png](despues/routine-builder-editor--390x844--light.png)
  - [routine-builder-editor--844x390--dark.png](despues/routine-builder-editor--844x390--dark.png)
  - [routine-builder-editor--1440x900--dark.png](despues/routine-builder-editor--1440x900--dark.png)
  - [routine-builder-editor--1440x900--light.png](despues/routine-builder-editor--1440x900--light.png)
  - [routine-builder-editor--390x844--dark--text-200.png](despues/routine-builder-editor--390x844--dark--text-200.png)

---

## 5. Veredicto Final

La **Sección 9: Constructor de rutinas** cumple el **100 % de los criterios del Gate de Salida** sin modificar lógica de negocio, stores ni servicios. Se autoriza el cierre y avance a la **Sección 10: Invitaciones, perfil y ajustes** (`ux/10-settings`).
