import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ClientKPIs, WeekDay, ExerciseProgress } from '../../client-detail.types';
import { WeightChartComponent, WeightEntry } from '../../../../../shared/components/weight-chart/weight-chart.component';
import { FcCardComponent } from '../../../../../shared/components/card/fc-card.component';

@Component({
  selector: 'app-client-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DecimalPipe, WeightChartComponent, FcCardComponent],
  template: `
    <div class="summary-wrap">
      <!-- KPIs (2 col móvil -> 4 col desktop) -->
      <section class="kpi-grid" aria-label="Indicadores del atleta">
        <fc-card variant="kpi">
          <span class="label">Adherencia (6 sem)</span>
          <div class="value-row">
            <span class="value tabular-nums">{{ kpis?.adherencePercent ?? 0 }}%</span>
            <span class="delta tabular-nums" [class.pos]="(kpis?.adherenceDelta ?? 0) >= 0">
              {{ (kpis?.adherenceDelta ?? 0) > 0 ? '+' : '' }}{{ kpis?.adherenceDelta ?? 0 }}%
            </span>
          </div>
          <div class="sub tabular-nums">{{ kpis?.daysCompleted ?? 0 }}/{{ kpis?.daysTotal ?? 30 }} días</div>
        </fc-card>

        <fc-card variant="kpi">
          <span class="label">Peso actual</span>
          <div class="value-row">
            <span class="value tabular-nums">{{ kpis?.currentWeight != null ? (kpis?.currentWeight | number:'1.0-1') + ' kg' : '—' }}</span>
            @if (kpis?.weightDelta != null) {
              <span class="delta tabular-nums" [class.pos]="(kpis?.weightDelta ?? 0) < 0">
                {{ (kpis?.weightDelta ?? 0) > 0 ? '↑' : '↓' }}
                {{ kpis?.weightDelta | number:'1.0-1' }} kg
              </span>
            }
          </div>
          <div class="sub">Últimos 30 días</div>
        </fc-card>

        <fc-card variant="kpi">
          <span class="label">Racha</span>
          <div class="value-row">
            <span class="value tabular-nums">{{ kpis?.currentStreak ?? 0 }}</span>
          </div>
          <div class="sub">Días seguidos</div>
        </fc-card>

        <fc-card variant="kpi" [class.alert]="isInactive()">
          <span class="label">Última actividad</span>
          <div class="value-row">
            <span class="value tabular-nums">{{ kpis?.lastWorkoutDate ? (kpis?.lastWorkoutDate | date:'d MMM') : '—' }}</span>
            @if (isInactive()) {
              <span class="alert-tag">Inactivo</span>
            }
          </div>
          <div class="sub tabular-nums">{{ inactiveDays() }} días sin registro</div>
        </fc-card>
      </section>

      <!-- Cuerpo responsivo (1 col móvil, 2 col desktop) -->
      <div class="detail-panels-grid">
        <fc-card class="chart-section">
          <app-weight-chart [entries]="weightHistory" />
        </fc-card>

        <div class="side-panels">
          <fc-card class="calendar-section">
            <h2>Actividad semanal</h2>
            <div class="week-row" role="group" aria-label="Días entrenados esta semana">
              @for (day of weekDays; track day.label) {
                <div class="day-col" [class]="day.status">
                  <span class="day-label">{{ day.label }}</span>
                  <div class="dot" aria-hidden="true"></div>
                </div>
              }
            </div>
          </fc-card>

          <fc-card class="lifts-section">
            <h2>Mejores marcas</h2>
            <div class="lifts-list">
              @for (ex of exerciseProgress; track ex.name) {
                <div class="lift-item">
                  <div class="lift-info">
                    <span class="name">{{ ex.name }}</span>
                    <span class="meta tabular-nums">Hace {{ ex.daysAgo }} d</span>
                  </div>
                  <div class="lift-val">
                    <span class="weight tabular-nums">{{ ex.bestWeight }} kg</span>
                    <span class="delta tabular-nums" [class.pos]="ex.delta > 0">
                      {{ ex.delta > 0 ? '+' : '' }}{{ ex.delta }} kg
                    </span>
                  </div>
                </div>
              } @empty {
                <p class="empty">No hay ejercicios registrados</p>
              }
            </div>
          </fc-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .summary-wrap {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-3);
    }

    @media (min-width: 1024px) {
      .kpi-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: var(--space-4);
      }
    }

    .label {
      color: var(--text-subtle);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      display: block;
      margin-bottom: var(--space-1-5);
      overflow-wrap: anywhere;
    }

    .value-row {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: var(--space-1-5);
      margin-bottom: var(--space-1);
    }

    .value {
      font-size: var(--font-size-fluid-2xl);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
      line-height: var(--line-height-tight);
    }

    .delta {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      padding: var(--space-0-5) var(--space-1-5);
      border-radius: var(--radius-sm);
      background: var(--surface-2);
      color: var(--text-muted);
      border: 1px solid var(--border);
      white-space: nowrap;
    }

    .pos {
      color: var(--badge-accent-text);
      background: var(--badge-accent-bg);
      border-color: var(--badge-accent-text);
    }

    .sub {
      color: var(--text-subtle);
      font-size: var(--font-size-xs);
    }

    fc-card.alert {
      border-color: var(--badge-danger-text);
    }

    .alert-tag {
      background: var(--badge-danger-bg);
      color: var(--badge-danger-text);
      padding: var(--space-0-5) var(--space-2);
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      text-transform: uppercase;
    }

    .alert .value {
      color: var(--danger-text);
    }

    .detail-panels-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-4);
      align-items: start;
    }

    @media (min-width: 1024px) {
      .detail-panels-grid {
        grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
      }
    }

    .side-panels {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      min-width: 0;
    }

    h2 {
      margin: 0 0 var(--space-3) 0;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .week-row {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: var(--space-1-5);
    }

    .day-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1-5);
    }

    .day-label {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      font-weight: var(--font-weight-bold);
    }

    .dot {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-sm);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    .done .dot {
      background: var(--accent);
      border-color: var(--accent);
    }

    .missed .dot {
      background: var(--badge-danger-bg);
      border-color: var(--badge-danger-text);
    }

    .done .day-label {
      color: var(--accent-text);
    }

    .lifts-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2-5);
    }

    .lift-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
    }

    .lift-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-0-5);
      min-width: 0;
    }

    .name {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text);
      overflow-wrap: anywhere;
    }

    .meta {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
    }

    .lift-val {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: var(--space-1);
      flex-shrink: 0;
    }

    .weight {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
    }

    .empty {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--text-subtle);
    }

    @media (max-width: 360px) {
      .summary-wrap {
        padding: var(--space-3);
      }
      .dot {
        width: 26px;
        height: 26px;
      }
    }
  `]
})
export class ClientSummaryComponent {
  @Input() kpis: ClientKPIs | null = null;
  @Input() weekDays: WeekDay[] = [];
  @Input() exerciseProgress: ExerciseProgress[] = [];
  @Input() weightHistory: WeightEntry[] = [];
  @Input() loading = false;
  @Input() clientId = '';

  inactiveDays(): number {
    if (!this.kpis?.lastWorkoutDate) return 0;
    const diff = Date.now() - new Date(this.kpis.lastWorkoutDate).getTime();
    return Math.max(0, Math.floor(diff / 86400000));
  }

  isInactive(): boolean {
    return this.inactiveDays() >= 5;
  }
}
