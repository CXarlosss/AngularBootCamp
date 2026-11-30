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

| Nº | Sección | Rutas Clave | Rol | Estado | Rama Git (Commit) | Informe |
|:---:|---|---|:---:|:---:|:---:|:---:|
| **0** | **Primitivas y tokens** | `/auth/login`, `/client/dev/streak` | Todos | 🟢 PASS (44/44: 0 scroll, 0 axe, 0 touch <44px) | `ux/0-primitives` (`c4d4b2e`) | [REPORT.md](0-primitives/REPORT.md) |
| **1** | **App shell y navegación** | `/client/dashboard`, `/coach/dashboard`, `/offline` | Atleta / Coach | 🟢 PASS (66/66: 0 scroll, 0 axe, 0 touch <44px, bottom nav coach) | `ux/1-shell` (`543dbbc`) | [REPORT.md](1-shell/REPORT.md) |
| **2** | **Auth y onboarding** | `/auth/login`, `/register`, `/auth/register-coach`, `/auth/register-client` | Público | 🟢 PASS (88/88: 0 scroll, 0 axe, 0 touch <44px, password toggles, safe areas) | `ux/2-auth` (`27ca7bd`) | [REPORT.md](2-auth/REPORT.md) |
| **3** | **Entreno de hoy y quick-log** | `/client/workout`, `/client/workout/:dayId` | Atleta | 🟢 PASS (22/22: 0 scroll, 0 axe, 0 touch <44px, Opción A Master-Detail + tabs) | `ux/3-today-workout` (`10dd924`) + `ux/3-today-workout-layout` (`24fa5bb`) | [REPORT.md](3-today-workout/REPORT.md) |
| **4** | **Home / dashboard del cliente** | `/client/dashboard` | Atleta | 🟢 PASS (22/22: 0 scroll, 0 axe, 0 touch <44px, dark/light AA, grid 2 col) | `ux/4-client-dashboard` (`fe879f0`) | [REPORT.md](4-client-dashboard/REPORT.md) |
| **5** | **Progreso y métricas** | `/client/progress`, `/client/history` | Atleta | 🟢 PASS (44/44: 0 scroll, 0 axe, 0 touch <44px, gráficos 320px + tabla SR) | `ux/5-progress` (`eb26fda`) | [REPORT.md](5-progress/REPORT.md) |
| **6** | **Chat y bandeja del coach** | `/client/chat`, `/coach/inbox` | Atleta / Coach | 🟢 PASS (44/44: 0 scroll, 0 axe, 0 touch <44px, maestro-detalle + dvh/teclado) | `ux/6-chat` (`766c1c0`) | [REPORT.md](6-chat/REPORT.md) |
| **7** | **Gamificación** | `/client/rank`, `/client/dev/streak` | Atleta | 🟢 PASS (44/44: 0 scroll, 0 axe, 0 touch <44px, AA dark/light, progressbar ARIA) | `ux/7-gamification` (`820f916`) | [REPORT.md](7-gamification/REPORT.md) |
| **8** | **Coach: lista y detalle de cliente** | `/coach/clients`, `/coach/clients/:clientId` | Coach | 🟢 PASS (44/44: 0 scroll, 0 axe, 0 touch <44px, buscador 16px, tablist ARIA) | `ux/8-coach-clients` (`a886244`) | [REPORT.md](8-coach-clients/REPORT.md) |
| **9** | **Constructor de rutinas** | `/coach/routine-builder` | Coach | 🟢 PASS (22/22: 0 scroll, 0 axe, 0 touch <44px, tarjetas móviles + reordenación + bottom sheet) | `ux/9-routine-builder` (`89c27a8`) | [REPORT.md](9-routine-builder/REPORT.md) |
| **10** | **Invitaciones, perfil y ajustes** | `/coach/invite-codes`, `/client/profile`, `/client/profile/frames`, `/client/profile/banner` | Atleta / Coach | 🟢 PASS (88/88: 0 scroll, 0 axe, 0 touch <44px, `aria-live`, grids sin `opacity` baja) | `ux/10-settings` (`5dbbc45`) | [REPORT.md](10-settings/REPORT.md) |

---

## 📈 Resumen de Estado Global
- **Fase 0 (Arnés de Verificación):** ✅ COMPLETADA Y AUDITADA ([HARNESS-REVIEW.md](HARNESS-REVIEW.md))
- **Secciones completadas (PASS automatizado):** **11 / 11** (`528/528` PASS `--strict` + `96/96` PASS estrés en `ux/integration`)
- **Commit verificado `ux/8-coach-clients`:** `a886244680edb66f29cb0909a351acb78776e77c` (`feat(ux): section 8 coach clients list and detail overhaul`)
- **Rutas dev en producción:** `/client/dev/*` excluidas del build de producción (`0` referencias en `dist/fitcoach/browser/*.js`)
- **Validación manual (iPhone/Android PWA + VoiceOver/TalkBack):** ⏳ Pendiente ([Checklist en SUMMARY.md](SUMMARY.md#8-checklist-de-validación-manual-pendiente))
- **Resumen ejecutivo global:** [SUMMARY.md](SUMMARY.md)
