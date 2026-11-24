# Informe de Auditoría y Verificación — Sección 6: Chat y Bandeja del Coach

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/6-chat`  
> **Fecha:** 2026-11-24  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 6: Chat y bandeja del coach** (`/client/chat` y `/coach/inbox`) ofrece la comunicación en tiempo real entre atleta y entrenador: ventana de conversación con burbujas propias y recibidas, separadores de fecha, tarjetas de rutina asignada, mensajes de sistema, indicador de escritura en vivo y bandeja maestro-detalle del entrenador con conteo de mensajes sin leer.

En la línea base (`antes`), la auditoría automatizada sobre las 44 combinaciones (2 rutas × 10 viewports × 2 temas + `text-200` y `reduced-motion`) y la inspección visual detectaron problemas críticos de accesibilidad y ergonomía:
- **31 violaciones serias en `axe-core` (`color-contrast`):**
  - En `/client/chat` (21 de 22 combinaciones): `.bubble-meta` aplicaba `opacity: 0.6` sobre `.bubble-time` (`var(--c-text-4)`), hundiendo el contraste por debajo del mínimo WCAG AA 4.5:1.
  - En `/coach/inbox` (las 10 combinaciones en tema claro): `.conv-list` tenía un fondo oscuro rígido `rgba(13, 15, 24, 0.5)`, produciendo un panel gris oscuro ilegible bajo el texto oscuro del tema claro.
- **Burbujas propias ilegibles en tema claro y colores rígidos:** `.bubble.own` usaba un degradado oscuro fijo (`#104e3b` → `#0a2e23`) con texto `var(--text)` (negro en tema claro) y `.conv-unread` usaba `var(--text)` sobre fondo verde.
- **Teclado móvil, safe areas y hueco muerto:** `.chat-input` fijaba `font-size: 14px !important` (disparando auto-zoom en iOS), `index.html` no declaraba `interactive-widget=resizes-content` ni `ChatWindowComponent` reaccionaba a `visualViewport`, y `.chat-input-area` sumaba `padding-bottom: 82px` sobre el padding inferior que ya reservaban `ClientLayoutComponent` y `CoachLayoutComponent`, dejando un hueco vacío de ~100px bajo el compositor móvil.
- **Maestro-detalle incompleto y landmarks:** `/coach/inbox` anidaba `<main class="chat-main">` dentro del `<main>` de `CoachLayoutComponent`, carecía de botón de retorno `44×44px` al abrir un hilo en móvil (`< 768px`), mostraba un estado vacío sin estilo en escritorio y usaba un ancho fijo de `320px` para la columna izquierda.

Tras migrar el 100% de estilos a `src/styles/tokens.css`, habilitar `interactive-widget=resizes-content` + `visualViewport`, corregir el contraste AA en burbujas/timestamps/separadores/badges en ambos temas, completar el patrón maestro-detalle con botón de retorno `44×44px` en móvil y poblar el arnés con hilos completos y badges reales de no leídos, la verificación estricta (`--phase=despues --strict`) certifica **44/44 combinaciones PASS: 0 desbordamientos horizontales, 0 fallos táctiles, 0 advertencias `< 44px` y 0 violaciones `axe-core`**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (320px a 1920px + landscape) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 0 advertencias | **0 advertencias** | = | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 31 violaciones | **0 violaciones** | -31 | ✅ **PASS** |
| **Contraste AA en Burbujas, Horas y Badges (Dark/Light)** | Timestamps `< 4.5:1`, lista oscura en light y burbuja propia ilegible | **100% `tokens.css`: `--accent`/`--accent-contrast` y `--surface`/`--text`** | Corregido | ✅ **PASS** |
| **Teclado Móvil, `dvh` y Safe Areas** | `14px` en input, hueco duplicado sobre bottom nav, sin `visualViewport` | **`16px` anti-zoom, `interactive-widget=resizes-content`, `visualViewport`, compositor alineado sin solapes** | Corregido | ✅ **PASS** |
| **Maestro-Detalle `/coach/inbox`** | Sin botón volver en móvil, `<main>` anidado, vacío sin estilo | **Lista ↔ hilo móvil con botón volver `44×44px`, split `clamp(240px, 34%, 340px)` en escritorio, `<section>` semántico** | Corregido | ✅ **PASS** |
| **Métricas Numéricas (`tabular-nums`)** | Parcial | **Completo en horas, fechas y badges de no leídos** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Teclado Virtual Móvil y Safe Areas (`src/index.html`, `client-chat.component.ts`, `chat-window.component.ts`, `chat.css`)**:
   - Se añadió `interactive-widget=resizes-content` al `<meta name="viewport">` en `src/index.html` y un listener de `window.visualViewport` (`resize`) en `ChatWindowComponent` para mantener el último mensaje visible al abrir el teclado virtual (respetando `prefers-reduced-motion`).
   - Se eliminó el doble padding inferior que generaba el hueco muerto sobre el bottom nav móvil, apoyándose en el contenedor `100dvh` de los layouts y ajustando el margen inferior de `:host` / `.inbox-layout` en `< 768px` para que el compositor descanse limpiamente justo encima de la barra inferior sin tapar mensajes ni ser tapado.
   - El compositor de mensaje utiliza `font-size: var(--input-font-size, 1rem)` (`16px`), `min-height: var(--touch-target-min, 44px)`, `aria-label="Escribe un mensaje"`, `enterkeyhint="send"`, y botón de envío `44×44px` separado con `gap: var(--space-2-5)` (`10px >= 8px`).

2. **Burbujas, Separadores de Fecha y Contraste AA en Ambos Temas (`chat-window.component.ts`, `chat.css`)**:
   - Se eliminó `@import '../../../../styles/client-theme.css'` y todos los colores hex/rgba rígidos.
   - Burbujas propias: `var(--accent)` + `var(--accent-contrast)` en texto, hora y doble check `✓✓`. Burbujas recibidas: `var(--surface)` + `var(--text)` con timestamp en `var(--text-subtle)` sin reducción de opacidad (`opacity: 1`).
   - Se añadieron separadores de fecha (`Hoy`, `Ayer`, fecha localizada), estilizado semántico para `.system-msg` (`--badge-accent-bg/text`) y tarjetas `.routine-card-msg` con botón `Ver` de `>= 44×44px`.
   - El área de mensajes expone `role="log" aria-live="polite"` y jerarquía de encabezados adaptativa (`headingLevel` `1` en `/client/chat`, `2` dentro de `/coach/inbox`).

3. **Bandeja Maestro-Detalle del Coach (`coach-inbox.component.ts`, `chat.css`)**:
   - Reemplazado `<main class="chat-main">` anidado por `<section class="chat-main" aria-label="Conversación activa">`, y lista de conversaciones con `<h1>Mensajes</h1>`, badge total `.inbox-unread-badge` y `<ul class="conv-items">` semántica.
   - En móvil (`< 768px`): muestra la bandeja a ancho completo y, al abrir un hilo, conmuta a la ventana de chat con botón de retorno `.chat-back-btn` (`44×44px`, `<fc-icon name="arrow-left">`, `aria-label="Volver a conversaciones"`).
   - En escritorio (`>= 768px`): vista dividida con `grid-template-columns: clamp(240px, 34%, 340px) minmax(0, 1fr)`, estado vacío de selección centrado con icono y texto guía, y estado sin clientes con CTA hacia `/coach/invite-codes`.

4. **Semillado Realista en Arnés (`e2e/ux-audit/audit-helpers.ts`)**:
   - Se añadieron mocks completos para `/profiles?coach_id=eq.*` (3 clientes), `/messages` (`GET` y `HEAD` con `content-range` y cabeceras CORS `access-control-expose-headers`) incluyendo mensajes enviados/recibidos de ayer y hoy, tarjeta de rutina, mensaje de sistema y contadores de no leídos (`1`, `2`, total `3`), asegurando que `limit=1` no colisione con `limit=100`.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas están almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/6-chat/antes/`
  - [client-chat-window--320x568--dark.png](antes/client-chat-window--320x568--dark.png)
  - [client-chat-window--390x844--light.png](antes/client-chat-window--390x844--light.png)
  - [client-chat-window--1440x900--dark.png](antes/client-chat-window--1440x900--dark.png)
  - [coach-inbox-screen--390x844--light.png](antes/coach-inbox-screen--390x844--light.png)
  - [coach-inbox-screen--1440x900--light.png](antes/coach-inbox-screen--1440x900--light.png)
- **Después (Verificado — 44/44 PASS):** `docs/ux-audit/6-chat/despues/`
  - [client-chat-window--320x568--dark.png](despues/client-chat-window--320x568--dark.png)
  - [client-chat-window--390x844--light.png](despues/client-chat-window--390x844--light.png)
  - [client-chat-window--844x390--dark.png](despues/client-chat-window--844x390--dark.png)
  - [client-chat-window--1440x900--dark.png](despues/client-chat-window--1440x900--dark.png)
  - [client-chat-window--1440x900--light.png](despues/client-chat-window--1440x900--light.png)
  - [coach-inbox-screen--320x568--dark.png](despues/coach-inbox-screen--320x568--dark.png)
  - [coach-inbox-screen--390x844--light.png](despues/coach-inbox-screen--390x844--light.png)
  - [coach-inbox-screen--1440x900--dark.png](despues/coach-inbox-screen--1440x900--dark.png)
  - [coach-inbox-screen--1440x900--light.png](despues/coach-inbox-screen--1440x900--light.png)

---

## 5. Veredicto Final

La **Sección 6: Chat y bandeja del coach** cumple el **100% de los criterios del Gate de Salida** sin modificar lógica de negocio, stores ni servicios. Se autoriza el cierre y avance a la **Sección 7: Gamificación**.
