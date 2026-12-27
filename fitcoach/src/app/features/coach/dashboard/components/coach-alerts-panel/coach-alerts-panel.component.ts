import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  CoachAlert,
  CoachAlertType,
  CoachAlertsService,
} from '../../../../../core/services/coach-alerts.service';
import { FcCardComponent, FcCardActionsDirective } from '../../../../../shared/components/card/fc-card.component';
import { FcIconComponent } from '../../../../../shared/components/icon/fc-icon.component';

type AlertFilter = 'all' | CoachAlertType;

@Component({
  selector: 'app-coach-alerts-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcCardComponent, FcCardActionsDirective, FcIconComponent],
  template: `
    <fc-card title="Alertas accionables">
      <div fcCardActions class="header-actions">
        @if (alertsSvc.alerts().length > 0) {
          <span class="alerts-count-badge tabular-nums" [class.has-high]="alertsSvc.highPriorityCount() > 0">
            {{ alertsSvc.alerts().length }}
          </span>
        }
        @if (alertsSvc.hasDismissedAlerts()) {
          <button type="button" class="restore-btn" (click)="alertsSvc.restoreDismissed()">
            Ver ocultas
          </button>
        }
      </div>

      @if (alertsSvc.loading() && alertsSvc.alerts().length === 0) {
        <div class="alerts-skeleton" aria-busy="true" aria-label="Analizando progreso de tus clientes">
          <div class="sk-row"></div>
          <div class="sk-row"></div>
        </div>
      } @else if (alertsSvc.alerts().length === 0) {
        <div class="alerts-empty">
          <span class="empty-check" aria-hidden="true">✓</span>
          <div>
            <p class="empty-title">Todo tu equipo va al día</p>
            <p class="empty-sub">Sin inactividad prolongada, estancamientos ni caídas de adherencia.</p>
          </div>
        </div>
      } @else {
        @if (alertsSvc.alerts().length > 1) {
          <div class="filter-chips" role="group" aria-label="Filtrar alertas por tipo">
            @for (f of filters; track f.key) {
              <button
                type="button"
                class="filter-chip"
                [class.active]="activeFilter() === f.key"
                [attr.aria-pressed]="activeFilter() === f.key"
                (click)="activeFilter.set(f.key)"
              >
                {{ f.label }}
              </button>
            }
          </div>
        }

        <div class="alerts-list" role="list">
          @for (alert of filteredAlerts(); track alert.id) {
            <article
              role="listitem"
              class="alert-card"
              [class.severity-high]="alert.severity === 'high'"
              [class.severity-medium]="alert.severity === 'medium'"
            >
              <div class="alert-main">
                <div class="alert-top">
                  <span class="alert-type-pill" [class]="'pill-' + alert.type">
                    {{ typeLabel(alert.type) }}
                  </span>
                  <span class="alert-client">{{ alert.clientName }}</span>
                  <button
                    type="button"
                    class="dismiss-btn"
                    (click)="alertsSvc.dismiss(alert.id)"
                    [attr.aria-label]="'Marcar alerta de ' + alert.clientName + ' como revisada'"
                    title="Marcar como revisada"
                  >
                    <fc-icon name="check" [size]="14" aria-hidden="true"></fc-icon>
                  </button>
                </div>

                <h3 class="alert-title">{{ alert.title }}</h3>
                <p class="alert-detail">{{ alert.detail }}</p>
              </div>

              <div class="alert-actions">
                <button
                  type="button"
                  class="action-btn primary"
                  (click)="openChat(alert)"
                >
                  <fc-icon name="message-square" [size]="14" aria-hidden="true"></fc-icon>
                  <span>Escribir</span>
                </button>
                <button
                  type="button"
                  class="action-btn secondary"
                  (click)="openClient(alert)"
                >
                  <fc-icon name="user" [size]="14" aria-hidden="true"></fc-icon>
                  <span>Ver ficha</span>
                </button>
              </div>
            </article>
          }

          @if (filteredAlerts().length === 0) {
            <p class="filter-empty">No hay alertas en esta categoría.</p>
          }
        </div>
      }
    </fc-card>
  `,
  styles: [`
    .header-actions {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
    }

    .alerts-count-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 24px;
      padding: 0 7px;
      border-radius: var(--radius-full);
      background: var(--badge-warning-bg, rgba(245, 158, 11, 0.18));
      color: var(--warning-text, #f59e0b);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
    }

    .alerts-count-badge.has-high {
      background: var(--badge-danger-bg, rgba(239, 68, 68, 0.16));
      color: var(--danger-text, #ef4444);
    }

    .restore-btn {
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-subtle);
      border-radius: var(--radius-sm);
      padding: 4px 8px;
      font-size: 11px;
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
    }

    .filter-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: var(--space-3);
    }

    .filter-chip {
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-muted);
      border-radius: var(--radius-full);
      padding: 4px 10px;
      font-family: inherit;
      font-size: 12px;
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      min-height: 30px;
    }

    .filter-chip.active {
      background: var(--badge-accent-bg);
      border-color: var(--accent-text);
      color: var(--badge-accent-text);
    }

    .alerts-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2-5);
    }

    .alert-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-left: 3px solid var(--warning-text, #f59e0b);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-2-5);
    }

    .alert-card.severity-high {
      border-left-color: var(--danger-text, #ef4444);
    }

    .alert-top {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .alert-type-pill {
      font-size: 11px;
      font-weight: var(--font-weight-bold);
      padding: 2px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .pill-inactivity {
      background: rgba(239, 68, 68, 0.16);
      color: var(--danger-text, #f87171);
    }

    .pill-plateau {
      background: rgba(245, 158, 11, 0.16);
      color: var(--warning-text, #fbbf24);
    }

    .pill-adherence_drop {
      background: rgba(59, 130, 246, 0.16);
      color: var(--info-text, #60a5fa);
    }

    .alert-client {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .dismiss-btn {
      margin-left: auto;
      width: 28px;
      height: 28px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-subtle);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .alert-title {
      margin: 4px 0 2px;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .alert-detail {
      margin: 0;
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      line-height: 1.4;
    }

    .alert-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .action-btn {
      min-height: 34px;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
    }

    .action-btn.primary {
      background: var(--accent);
      color: var(--accent-contrast);
      border: none;
    }

    .action-btn.secondary {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .alerts-empty {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      border-radius: var(--radius-md);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    .empty-check {
      width: 32px;
      height: 32px;
      border-radius: var(--radius-full);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: var(--font-weight-extrabold);
      flex-shrink: 0;
    }

    .empty-title {
      margin: 0 0 2px;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .empty-sub,
    .filter-empty {
      margin: 0;
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
    }

    .alerts-skeleton {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .sk-row {
      height: 76px;
      border-radius: var(--radius-md);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
  `],
})
export class CoachAlertsPanelComponent {
  readonly alertsSvc = inject(CoachAlertsService);
  private router = inject(Router);

  activeFilter = signal<AlertFilter>('all');

  readonly filters: Array<{ key: AlertFilter; label: string }> = [
    { key: 'all', label: 'Todas' },
    { key: 'inactivity', label: 'Inactividad' },
    { key: 'plateau', label: 'Estancamiento' },
    { key: 'adherence_drop', label: 'Adherencia' },
  ];

  readonly filteredAlerts = computed(() => {
    const f = this.activeFilter();
    const all = this.alertsSvc.alerts();
    return f === 'all' ? all : all.filter((a) => a.type === f);
  });

  typeLabel(type: CoachAlertType): string {
    switch (type) {
      case 'inactivity':
        return 'Inactividad';
      case 'plateau':
        return 'Estancamiento';
      case 'adherence_drop':
        return 'Adherencia';
    }
  }

  openChat(alert: CoachAlert): void {
    this.router.navigate(['/coach/inbox'], {
      queryParams: { client: alert.clientId },
    });
  }

  openClient(alert: CoachAlert): void {
    this.router.navigate(['/coach/clients', alert.clientId]);
  }
}

