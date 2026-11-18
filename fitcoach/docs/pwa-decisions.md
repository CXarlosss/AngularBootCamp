# Decisiones de Arquitectura e Implementación PWA - FitCoach

Este documento registra las decisiones tomadas durante el endurecimiento y modernización de la Progressive Web App (PWA) de FitCoach en la rama `feat/pwa-fixes`.

---

## 1. Iconografía y Favicon (Bloque 1)

### 1.1 Fuente Vectorial Única
- Se creó `tools/icon-source.svg` y `tools/icon-maskable-source.svg` conteniendo el monograma "FC" con la paleta oficial de la marca: fondo `#080a0f`, degradado esmeralda `#34D399` a `#059669` y acento blanco.
- Se implementó `tools/generate-icons.mjs` utilizando `sharp` como motor de renderizado de alta fidelidad, generando de forma 100% reproducible:
  - 8 tamaños estándar con `purpose: "any"`: 72, 96, 128, 144, 152, 192, 384, 512.
  - 2 tamaños dedicados con `purpose: "maskable"`: 192 y 512, diseñados con fondo sin esquinas redondeadas y el monograma contenido dentro del 80% de la zona segura circular (radio de seguridad según la especificación W3C).
  - `apple-touch-icon.png` (180×180).
  - `favicon.svg` y `favicon.ico` (48×48).
  - Badges monocromos en blanco puro para la barra de notificaciones del sistema: `badge-72x72.png` y `badge-96x96.png`.

Todos los iconos superan 1 KB de peso (de 4.2 KB a 40.8 KB), eliminando los archivos temporales vacíos de 68 bytes.

---

## 2. Web App Manifest y Metadatos iOS (Bloque 2)

- **Identificador (`id`):** `/?source=pwa` para asegurar estabilidad en la instalación y no romper atajos al actualizar URLs.
- **Idioma y Categorías:** `lang: "es"`, `dir: "ltr"`, `categories: ["health", "fitness", "sports"]`.
- **Orientación:** Cambiada de `orientation: "portrait"` a `orientation: "any"`. FitCoach ahora soporta diseño adaptativo y panel lateral de escritorio (≥768px), por lo que no debe forzarse vertical en tablets, portátiles ni pantallas plegables.
- **Separación de Iconos:** Se han declarado en entradas independientes los iconos con `purpose: "any"` y `purpose: "maskable"`, cumpliendo estrictamente con el estándar W3C y los validadores de Chrome DevTools.
- **Shortcuts de Acceso Rápido:**
  - `Entreno de hoy` (`/client/workout`) con icono de 96×96.
  - `Chat con tu entrenador` (`/client/chat`) con icono de 96×96.
- **Screenshots:** Se generaron 3 capturas reales: 2 en formato `narrow` (375×812) y 1 en formato `wide` (1280×720) para habilitar el banner de instalación enriquecido de Chrome/Edge.
- **Metadatos en `index.html`:** Enlazados `apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` y `apple-mobile-web-app-title`.

---

## 3. Coexistencia de Service Workers (Bloque 3)

### 3.1 El Conflicto
FitCoach utiliza dos Service Workers en producción:
1. `ngsw-worker.js` (Angular Service Worker): gestiona el ciclo de vida de la PWA, la caché offline de la shell, estilos, fuentes y assets estáticos.
2. `firebase-messaging-sw.js` (Firebase Cloud Messaging): gestiona las notificaciones push en segundo plano (`onBackgroundMessage`).

Si ambos compiten por el scope raíz (`/`), se producen condiciones de carrera, interceptaciones no deseadas de peticiones push y bloqueos en las actualizaciones.

### 3.2 La Solución de Aislamiento de Scope
- **Scope dedicado para FCM:** En `fcm.service.ts`, `firebase-messaging-sw.js` se registra con `scope: '/firebase-cloud-messaging-push-scope'`.
- **Exclusión explícita en `ngsw-config.json`:**
  ```json
  "navigationUrls": [
    "/**",
    "!/**/*.*",
    "!/firebase-messaging-sw.js",
    "!/firebase-cloud-messaging-push-scope/**"
  ]
  ```
  De esta forma, `ngsw-worker.js` controla el 100% de la aplicación web y sus rutas SPA, sin interceptar ni cachear el worker de mensajería push.
- **Generación en Build:** `set-env.js` genera `public/firebase-messaging-sw.js` inyectando las variables de entorno de Firebase y configurando el icono `icon-192x192.png` y el badge monocromo `badge-96x96.png`.

---

## 4. Experiencia PWA y Offline (Bloque 4)

- **Gestión de Actualizaciones (`PwaService` + `SwUpdate`):**
  - Escucha eventos `VERSION_READY`.
  - Muestra un banner flotante accesible (`role="status"`, `aria-live="polite"`).
  - **Protección de entrenamientos activos:** Si el usuario tiene un entrenamiento en curso (`localStorage.getItem('active_workout')`), no fuerza la recarga automática para evitar pérdidas de datos; solicita confirmación previa al atleta.
- **Instalación Proactiva:**
  - Captura el evento `beforeinstallprompt` y expone señal reactiva `canInstall()`.
  - En iOS Safari, despliega una guía visual explicativa indicando cómo usar el botón "Compartir" y "Añadir a pantalla de inicio".
- **Página Fallback Offline (`/offline`):**
  - Para rutas que requieran red y no estén cacheadas, se proporciona una pantalla clara en español recordando que FitCoach sigue funcionando en modo offline y que los datos se sincronizarán al recuperar cobertura.

