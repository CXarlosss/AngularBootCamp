# Informe de Auditoría y Verificación — Sección 2: Auth y Onboarding

> **Estado del Gate:** ✅ **PASS COMPLETO**  
> **Rama Git:** `ux/2-auth`  
> **Fecha:** 2026-11-23  
> **Responsable:** Staff Frontend Engineer + Product Designer  

---

## 1. Resumen Ejecutivo

La **Sección 2: Auth y Onboarding** comprende los flujos de autenticación y registro de FitCoach:
- `/auth/login`: inicio de sesión con validación y recuperación de contraseña.
- `/register`: verificación de código de invitación y registro general de atletas.
- `/auth/register-coach`: creación de cuenta y onboarding de entrenadores.
- `/auth/register-client`: registro de atleta con código de invitación del coach.

En la línea base (`antes`), la sección presentaba:
- **42 fallos de objetivos táctiles críticos (< 24px WCAG 2.2 AA 2.5.8) y 2 advertencias comerciales (< 44px):** los enlaces de retroceso (`a.back-link`) en los formularios de registro de cliente y coach medían solo 20px de altura efectiva, dificultando su accionamiento en dispositivos táctiles.
- **Riesgo de corte de interfaz en landscape (844x390) y texto al 200%:** los contenedores `.auth-screen` y `.register-screen` utilizaban `overflow: hidden` o alturas rígidas con `100vh`, impidiendo el scroll vertical natural cuando el teclado virtual o la orientación horizontal reducían la ventana gráfica.
- **Ausencia de toggle de visibilidad de contraseña:** no existía botón accesible para revelar/ocultar contraseñas en campos de texto, reduciendo la usabilidad móvil y aumentando errores tipográficos.
- **Falta de atributos de ergonomía móvil y accesibilidad de formularios:** inputs sin `inputmode` específico (`email`, `text`), sin `autocomplete` para gestores de contraseñas (`current-password`, `new-password`, `email`, `name`), y mensajes de error desconectados de las dianas sin `aria-describedby` ni `aria-invalid`.
- **Inconsistencias de tokens:** el componente de registro utilizaba variables CSS obsoletas no estándar (`--color-background-primary`, etc.) y colores hexadecimales en lugar de `tokens.css`.

Tras la implementación de ergonomía móvil completa, toggles accesibles de contraseña, scroll adaptativo en landscape/200% zoom y estandarización total de tokens, la suite de verificación Playwright (`--phase=despues --strict`) certifica **0 violaciones de accesibilidad, 0 desbordamientos horizontales y 0 advertencias táctiles en la totalidad de las 88 combinaciones evaluadas (4 rutas x 10 viewports x 2 temas + texto 200% + reduced motion)**.

---

## 2. Tabla Comparativa de Métricas Gate

| Criterio | Antes (Línea Base) | Después (Verificación) | Delta | Estado Gate |
|---|:---:|:---:|:---:|:---:|
| **Scroll Horizontal** (toda la matriz) | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Touch Targets < 24px** (WCAG 2.2 AA 2.5.8) | 42 fallos | **0 fallos** | -42 | ✅ **PASS** |
| **Touch Targets < 44px** (Estándar comercial) | 2 advertencias | **0 advertencias** | -2 | ✅ **PASS** |
| **axe-core Violaciones Críticas** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **axe-core Violaciones Serias** | 0 fallos | 0 fallos | = | ✅ **PASS** |
| **Contraste AA en ambos temas** | Cumple | **Cumple $\ge 4.5:1$ y $\ge 7:1$** | = | ✅ **PASS** |
| **Toggle de Contraseña Accesible** | Inexistente | **Implementado $\ge 44\times44\text{px}$ con aria-pressed** | +100% | ✅ **PASS** |
| **Ergonomía Móvil (inputmode / autocomplete)** | Incompleto | **Completo en los 4 flujos** | Corregido | ✅ **PASS** |
| **Scroll en Móvil Landscape / Zoom 200%** | Riesgo `overflow: hidden` | **Scroll vertical elástico y safe areas** | Corregido | ✅ **PASS** |
| **Asociación de Errores (ARIA)** | Desconectado | **`aria-invalid` y `aria-describedby`** | Corregido | ✅ **PASS** |
| **Tests Unitarios (Vitest)** | 36 / 36 pasando | 36 / 36 pasando | 0 regresiones | ✅ **PASS** |
| **Compilación de Producción (`build`)** | Exitoso | Exitoso | 0 regresiones | ✅ **PASS** |
| **Linter (`nx lint`)** | 0 errores | 0 errores | 0 errores | ✅ **PASS** |

---

## 3. Decisiones Técnicas y de Diseño

1. **Scroll Vertical Elástico y Safe Areas (`auth.css` & `register.component.scss`)**:
   - Se reemplazó el restrictivo `overflow: hidden` por:
     ```css
     min-height: 100dvh;
     min-height: 100svh;
     overflow-x: hidden;
     overflow-y: auto;
     -webkit-overflow-scrolling: touch;
     box-sizing: border-box;
     padding: max(var(--space-4, 16px), env(safe-area-inset-top))
              max(var(--space-4, 16px), env(safe-area-inset-right))
              max(var(--space-4, 16px), env(safe-area-inset-bottom))
              max(var(--space-4, 16px), env(safe-area-inset-left));
     ```
   - Las tarjetas `.auth-card` y `.register-card` adoptaron `margin: auto 0;`, garantizando que en pantallas grandes queden centradas verticalmente y en landscape (`844x390`) o zoom al 200% puedan desplazarse suavemente sin cortar el botón de submit ni los enlaces inferiores.

2. **Área Táctil Comercial en Enlaces de Retorno (`.back-link`)**:
   - Se ajustó el enlace de navegación hacia atrás con padding táctil de 44px:
     ```css
     .back-link {
       min-height: var(--touch-target-min, 44px);
       min-width: var(--touch-target-min, 44px);
       padding: 8px 12px;
       margin-left: -12px;
       display: inline-flex;
       align-items: center;
       gap: 6px;
       border-radius: var(--radius-md, 8px);
     }
     ```
   - Se eliminaron por completo las 42 violaciones WCAG y 2 advertencias táctiles.

3. **Toggle de Mostrar/Ocultar Contraseña (`.password-toggle-btn`)**:
   - Implementado en `login.component.ts`, `register-coach.component.ts`, `register-client.component.ts` y `register.component.ts`.
   - Dimensiones `44x44px`, `aria-label="Mostrar contraseña"` / `"Ocultar contraseña"`, `[attr.aria-pressed]="showPassword()"`, e iconos vectoriales `eye` y `eye-off` mediante `FcIconComponent`.
   - El input asociado cuenta con `padding-right: 48px` para evitar que el texto de la contraseña se solape con el icono del botón.

4. **Prevención de Zoom Automático en iOS y Teclado Virtual**:
   - Todos los inputs garantizan `font-size: 1rem (16px)` (`var(--input-font-size, 1rem)`) y altura de 48px (`var(--input-height, 48px)`).
   - Se añadió `scroll-margin-top: 24px; scroll-margin-bottom: 24px;` en los inputs para asegurar que el teclado virtual no oculte el campo enfocado.
   - Atributos móviles optimizados:
     - Email: `type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false"`.
     - Nombre: `type="text" inputmode="text" autocomplete="name" autocapitalize="words"`.
     - Código de invitación: `type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false"`.
     - Contraseña Login: `type="password" autocomplete="current-password"`.
     - Contraseña Registro: `type="password" autocomplete="new-password"`.

5. **Accesibilidad y Notificaciones de Error en Formularios**:
   - Estados de error enlazados semánticamente con `[attr.aria-invalid]="!!error()"` y `[attr.aria-describedby]="error() ? 'login-error' : null"`.
   - Contenedores de error con `role="alert"` y `aria-live="polite"`.
   - Enlace `Iniciar sesión` en el registro corregido para apuntar consistentemente a `/auth/login`.

6. **Migración a Tokens del Design System (`register.component.scss`)**:
   - Eliminados todos los valores ad-hoc y sustituidos por variables de `tokens.css`: `--glass-surface`, `--glass-border`, `--color-text-primary`, `--color-text-secondary`, `--radius-xl`, `--font-family-base`, etc.

---

## 4. Evidencias Visuales (Antes / Después)

Todas las capturas se encuentran almacenadas en el repositorio:
- **Antes (Línea Base):** `docs/ux-audit/2-auth/antes/`
  - [auth-login--390x844--dark.png](antes/auth-login--390x844--dark.png)
  - [auth-login--844x390--dark.png](antes/auth-login--844x390--dark.png)
  - [auth-register-coach--390x844--dark.png](antes/auth-register-coach--390x844--dark.png)
  - [auth-register-client--390x844--dark.png](antes/auth-register-client--390x844--dark.png)
- **Después (Verificado):** `docs/ux-audit/2-auth/despues/`
  - [auth-login--390x844--dark.png](despues/auth-login--390x844--dark.png)
  - [auth-login--844x390--dark.png](despues/auth-login--844x390--dark.png)
  - [auth-login--390x844--dark--text-200.png](despues/auth-login--390x844--dark--text-200.png)
  - [auth-login--390x844--dark--reduced-motion.png](despues/auth-login--390x844--dark--reduced-motion.png)
  - [auth-register-coach--390x844--dark.png](despues/auth-register-coach--390x844--dark.png)
  - [auth-register-client--390x844--dark.png](despues/auth-register-client--390x844--dark.png)
  - [auth-register--390x844--dark.png](despues/auth-register--390x844--dark.png)

---

## 5. Veredicto Final

La **Sección 2: Auth y Onboarding** cumple el **100% de los criterios del Gate de Salida**. Se autoriza el cierre y avance a la **Sección 3: Entreno de hoy y quick-log (pantalla crítica)**.
