# Informe de Bundle Inicial y Carga Dinámica de Firebase — Bloque 2

> **Comando ejecutado:** `npx nx build --stats-json` (producción, Angular 21 / esbuild)  
> **Artefacto analizado:** `dist/fitcoach/stats.json`  
> **Estado:** 🟢 **PASS** (build sin errores, 0 bytes de Firebase en bundle inicial y 0 bytes de Firebase en `client-dashboard-component`).

---

## 1. Top 10 Módulos Más Pesados del Bundle Inicial (`557.05 kB` raw / `145.33 kB` transfer)

Extraídos directamente de los `outputs` iniciales (`main-*.js` + grafo estático `import-statement` + `styles-*.css`) en `dist/fitcoach/stats.json`:

| # | Tamaño en salida (`bytesInOutput`) | Módulo | Rol en arranque |
|:---:|---:|---|---|
| 1 | `91.37 kB` | `node_modules/@angular/core/fesm2022/_debug_node-chunk.mjs` | Runtime core de Angular (signals, DI, change detection) |
| 2 | `67.37 kB` | `node_modules/@angular/router/fesm2022/_router-chunk.mjs` | Router principal y resolución de rutas/guards |
| 3 | `50.47 kB` | `node_modules/@supabase/auth-js/dist/module/GoTrueClient.js` | Autenticación y sesión de Supabase (`supabase.client.ts` / `AuthService`) |
| 4 | `24.41 kB` | `node_modules/@supabase/phoenix/priv/static/phoenix.mjs` | Cliente WebSocket base de Supabase Realtime |
| 5 | `24.02 kB` | `node_modules/@angular/core/fesm2022/_effect-chunk2.mjs` | Efectos y scheduler reactivo de Angular |
| 6 | `19.63 kB` | `node_modules/@supabase/storage-js/dist/index.mjs` | Subcliente Storage incluido en `@supabase/supabase-js` |
| 7 | `15.46 kB` | `node_modules/@angular/common/fesm2022/_common_module-chunk.mjs` | Directivas/pipes base de Angular |
| 8 | `15.24 kB` | `node_modules/@supabase/postgrest-js/dist/index.mjs` | Cliente REST PostgREST incluido en `@supabase/supabase-js` |
| 9 | `13.38 kB` | `node_modules/@angular/router/fesm2022/_router_module-chunk.mjs` | Directivas y proveedores de router |
| 10 | `7.91 kB` | `node_modules/@angular/platform-browser/fesm2022/_dom_renderer-chunk.mjs` | Renderizador DOM de navegador |

*(Agregado por paquete en el bundle inicial: `@angular/core` `124.90 kB`, `@supabase/auth-js` `86.68 kB`, `@angular/router` `80.75 kB`, `@supabase/realtime-js` `27.54 kB`, `src/app/core` `26.90 kB`, `@supabase/phoenix` `24.41 kB`, `@angular/common` `23.60 kB`, `@supabase/storage-js` `19.63 kB`, `rxjs` `16.66 kB`, `@supabase/postgrest-js` `15.24 kB`, más `styles-*.css` `39.84 kB`.)*

---

## 2. Diagnóstico de Firebase y Optimización con `import()` Dinámico

### ¿Por qué aparecía Firebase en el build?
- **Hallazgo real en `stats.json`:** Firebase **no** estaba en el bundle inicial (`0.00 kB` en `main` y chunks iniciales), sino empaquetado estáticamente dentro del chunk lazy **`client-dashboard-component`** (`48.71 kB` raw dentro de `83.53 kB`, el **59%** del chunk del dashboard).
- **Causa:** `ClientDashboardComponent` inyecta `FcmService` (`src/app/core/services/fcm.service.ts`), el cual tenía imports estáticos de `firebase/app` y `firebase/messaging` usados únicamente para **notificaciones push (FCM)**, e inicializaba la SDK incluso cuando `Notification.permission === 'default'` (usuario sin activar push).

### Cambio aplicado (solo `FcmService`, sin tocar auth ni lógica de otros servicios)
- En [fcm.service.ts](../../src/app/core/services/fcm.service.ts):
  - Sustituidos los imports estáticos por `import type { FirebaseApp } from 'firebase/app'` e `import type { Messaging } from 'firebase/messaging'`.
  - Carga bajo demanda mediante `Promise.all([import('firebase/app'), import('firebase/messaging')])` en `ensureFirebaseMessaging()`, invocada **exclusivamente** cuando las notificaciones push ya tienen permiso `granted` o cuando el usuario las activa mediante `requestPermission()`.

### Impacto Medido en `stats.json` (Antes vs. Después)

| Chunk / Métrica | Antes (import estático) | Después (`import()` dinámico) | Delta |
|---|---:|---:|---:|
| **Bundle inicial (Raw / Transfer)** | `557.05 kB` / `145.33 kB` | `557.05 kB` / `145.33 kB` | `0.00 kB` (Firebase no estaba en inicial) |
| **`client-dashboard-component` (Raw)** | `83.53 kB` | **`34.26 kB`** | **`-49.27 kB` (`-59.0%`)** |
| **`client-dashboard-component` (Transfer)** | `20.29 kB` | **`7.86 kB`** | **`-12.43 kB` (`-61.3%`)** |
| **Firebase dentro de `client-dashboard-component`** | `48.71 kB` | **`0.00 kB`** | **`-48.71 kB` (`-100%`)** |
| **Chunks bajo demanda de Firebase (`firebase/app`, `firebase/messaging`)** | Inlineado en dashboard | `0.72 kB` + `25.86 kB` + `26.73 kB` (lazy) | Solo se descargan si el usuario activa push |

> **Nota sobre presupuesto inicial (`557.05 kB` > warning `500 kB`):** El exceso de `57.05 kB` se debe exclusivamente a Angular core/router + el monolito `@supabase/supabase-js` (`~180 kB` raw cargados por `supabase.client.ts` y `AuthService` al arrancar). Reducirlo por debajo de `500 kB` requeriría refactorizar la inicialización de `AuthService` / `supabase.client.ts`, fuera del alcance permitido en esta fase.

