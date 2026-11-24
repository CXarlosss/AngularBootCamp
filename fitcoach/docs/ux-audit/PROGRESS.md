# Estado de Avance — Rediseño UX/UI Comercial FitCoach

Documento maestro para seguimiento sección por sección. Mantenido actualizado tras cada fase de auditoría e implementación.

---

## 🧭 Criterios del Gate de Salida (PASS Requerido para Avanzar)
1. **Responsive**: Cero scroll horizontal en toda la matriz de viewports (320px a 1920px y landscape). Safe areas respetadas (`dvh`, `env(safe-area-inset-*)`). Texto 200% sin pérdida funcional.
2. **Interacción**: Objetivos táctiles $\ge 44\times44$ px (mínimo absoluto $24\times24$ px, WCAG 2.2 AA). Hover solo bajo `@media (hover: hover)`.
3. **Accesibilidad**: Cero violaciones `serious` o `critical` en `axe-core`. Contraste AA en tema oscuro y claro. Foco visible e interacción por teclado completa.
4. **Calidad Visual**: Tokens estrictos de `tokens.css`. Tipografía fluida con `clamp()`, `tabular-nums` en números deportivos. Estados loading/skeleton, vacío y error.
5. **Regresión**: `npm run test` verde (36/36 tests pasando), `npm run build` verde, lint sin errores.

---

## 📋 Matriz de Secciones

| Nº | Sección | Rutas Clave | Rol | Estado | Rama Git | Informe |
|:---:|---|---|:---:|:---:|:---:|:---:|
| **0** | **Primitivas y tokens** | `/auth/login`, `/client/dev/streak` | Todos | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px) | `ux/0-primitives` | [REPORT.md](0-primitives/REPORT.md) |
| **1** | **App shell y navegación** | `/client/dashboard`, `/coach/dashboard`, `/offline` | Atleta / Coach | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, bottom nav coach) | `ux/1-shell` | [REPORT.md](1-shell/REPORT.md) |
| **2** | **Auth y onboarding** | `/auth/login`, `/register`, `/auth/register-coach`, `/auth/register-client` | Público | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, password toggles, safe areas) | `ux/2-auth` | [REPORT.md](2-auth/REPORT.md) |
| **3** | **Entreno de hoy y quick-log** | `/client/workout`, `/client/workout/:dayId` | Atleta | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, Opción A Master-Detail + tabs) | `ux/3-today-workout-layout` | [REPORT.md](3-today-workout/REPORT.md) |
| **4** | **Home / dashboard del cliente** | `/client/dashboard` | Atleta | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, dark/light AA, grid 2 col) | `ux/4-client-dashboard` | [REPORT.md](4-client-dashboard/REPORT.md) |
| **5** | **Progreso y métricas** | `/client/progress`, `/client/history` | Atleta | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, gráficos 320px + tabla SR) | `ux/5-progress` | [REPORT.md](5-progress/REPORT.md) |
| **6** | **Chat y bandeja del coach** | `/client/chat`, `/coach/inbox` | Atleta / Coach | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, maestro-detalle + dvh/teclado) | `ux/6-chat` | [REPORT.md](6-chat/REPORT.md) |
| **7** | **Gamificación** | `/client/rank`, `/client/dev/streak` | Atleta | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, AA dark/light, progressbar ARIA) | `ux/7-gamification` | [REPORT.md](7-gamification/REPORT.md) |
| **8** | **Coach: lista y detalle de cliente** | `/coach/clients`, `/coach/clients/:clientId` | Coach | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, buscador 16px, tablist ARIA) | `ux/8-coach-clients` | [REPORT.md](8-coach-clients/REPORT.md) |
| **9** | **Constructor de rutinas** | `/coach/routine-builder` | Coach | 🟢 PASS (Gate 100% verificado: 0 scroll, 0 fallos axe, 0 touch <44px, tarjetas móviles + reordenación + bottom sheet) | `ux/9-routine-builder` | [REPORT.md](9-routine-builder/REPORT.md) |
| **10** | **Invitaciones, perfil y ajustes** | `/coach/invite-codes`, `/client/profile`, `/client/profile/frames`, `/client/profile/banner` | Atleta / Coach | ⏳ SIGUIENTE EN COLA | `ux/10-settings` | [REPORT.md](10-settings/REPORT.md) |

---

## 📈 Resumen de Estado Global
- **Fase 0 (Arnés de Verificación):** ✅ COMPLETADA Y VERIFICADA
- **Secciones completadas (PASS):** 10 / 11
- **Sección 0 (`0-primitives`):** ✅ PASS COMPLETO (Rama `ux/0-primitives`)
- **Sección 1 (`1-shell`):** ✅ PASS COMPLETO (Rama `ux/1-shell`)
- **Sección 2 (`2-auth`):** ✅ PASS COMPLETO (Rama `ux/2-auth`)
- **Sección 3 (`3-today-workout`):** ✅ PASS COMPLETO (Ramas `ux/3-today-workout` + `ux/3-today-workout-layout`)
- **Sección 4 (`4-client-dashboard`):** ✅ PASS COMPLETO (Rama `ux/4-client-dashboard`)
- **Sección 5 (`5-progress`):** ✅ PASS COMPLETO (Rama `ux/5-progress`)
- **Sección 6 (`6-chat`):** ✅ PASS COMPLETO (Rama `ux/6-chat`)
- **Sección 7 (`7-gamification`):** ✅ PASS COMPLETO (Rama `ux/7-gamification`)
- **Sección 8 (`8-coach-clients`):** ✅ PASS COMPLETO (Rama `ux/8-coach-clients`)
- **Sección 9 (`9-routine-builder`):** ✅ PASS COMPLETO (Rama `ux/9-routine-builder`)
- **Próxima sección en cola:** `10-settings` (Invitaciones, perfil y ajustes)

