# Arnés de Auditoría UX/UI Comercial — FitCoach

Arnés automatizado con **Playwright** y **@axe-core/playwright** para la evaluación continua de accesibilidad (WCAG 2.2 AA), responsividad (320px a 1920px), objetivos táctiles y calidad visual sección por sección.

---

## 🎯 Capacidades del Arnés

1. **Matriz Completa de Viewports**:
   - `320x568` — Móvil estrecho (iPhone SE base mínima).
   - `360x640` — Android compacto común.
   - `390x844` — iPhone estándar moderno.
   - `430x932` — Móvil pantalla grande (Pro Max).
   - `844x390` — Móvil apaisado (Landscape en sesión deportiva).
   - `768x1024` — iPad / Tablet vertical (Breakpoint de escritorio).
   - `1024x768` — Tablet apaisada / Portátil pequeño.
   - `1280x800` — Portátil estándar 13".
   - `1440x900` — Monitor escritorio estándar.
   - `1920x1080` — Monitor escritorio Full HD.

2. **Temas y Escenarios**:
   - Tema Oscuro (`[data-theme='dark']`, por defecto).
   - Tema Claro (`[data-theme='light']`).
   - Texto al 200% (`document.documentElement.style.fontSize = '200%'`).
   - Movimiento reducido (`prefers-reduced-motion: reduce`).

3. **Verificaciones Automatizadas por cada Combinación**:
   - **Captura visual**: Guardada en `docs/ux-audit/<seccion>/<antes|despues>/`.
   - **Detección de desbordamiento horizontal**: `document.documentElement.scrollWidth <= window.innerWidth` con localización de selectores y coordenadas del elemento infractor.
   - **Objetivos táctiles**:
     - *Mínimo absoluto:* $\ge 24\times24$ CSS px (WCAG 2.2 AA 2.5.8).
     - *Estándar táctil comercial:* $\ge 44\times44$ CSS px en dispositivos móviles y táctiles.
   - **Auditoría de Accesibilidad**:
     - Barrido completo con `@axe-core/playwright` (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`).
     - Alerta de infracciones `critical`, `serious` y `moderate`.
   - **Sesión y Autenticación**:
     - Pre-sembrado de tokens de desarrollo en `localStorage` (`sb-btfafaujqwldptlfpmfb-auth-token`) para roles `client` y `coach`.
     - Interceptores para mocking de Supabase REST para pruebas sin flakiness de red.

---

## 🚀 Comandos de Ejecución

### 1. Auditar una sección específica (Línea base / Antes)
```bash
npm run ux:audit -- --section=0-primitives
npm run ux:audit -- --section=auth
npm run ux:audit -- --section=shell
npm run ux:audit -- --section=today-workout
```

### 2. Auditar la fase de verificación (Después del cambio)
```bash
npm run ux:audit -- --section=0-primitives --phase=despues
```

### 3. Modo estricto (Gate de Salida — falla el test si no pasa 100%)
```bash
npm run ux:audit -- --section=0-primitives --phase=despues --strict
```

### 4. Auditar todas las secciones de una sola vez
```bash
npm run ux:audit
```

---

## 📁 Estructura de Salida
Cada ejecución genera o actualiza:
- `docs/ux-audit/<seccion>/antes/`: Capturas en PNG de la línea base antes de refactorizar.
- `docs/ux-audit/<seccion>/despues/`: Capturas en PNG tras aplicar las mejoras.
- `docs/ux-audit/<seccion>/<fase>-audit-results.json`: Datos estructurados de la ejecución.
- `docs/ux-audit/<seccion>/<fase>-audit-summary.md`: Tabla de métricas y fallos encontrados.
- `docs/ux-audit/PROGRESS.md`: Estado global de avance del proyecto.

