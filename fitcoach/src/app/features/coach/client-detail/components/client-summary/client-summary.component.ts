import { Component, Input } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ClientKPIs, WeekDay, ExerciseProgress } from '../../client-detail.types';
import { WeightChartComponent, WeightEntry } from '../../../../../shared/components/weight-chart/weight-chart.component';
import { FcCardComponent } from '../../../../../shared/components/card/fc-card.component';

@Component({
  selector: 'app-client-summary',
  standalone: true,
  imports: [CommonModule, DecimalPipe, WeightChartComponent, FcCardComponent],
  template: `
    <div class="summary-grid">
      <!-- KPIs -->
      <fc-card variant="kpi">
        <span class="label">Adherencia (6 sem)</span>
        <div class="value-row">
          <span class="value">{{ kpis?.adherencePercent }}%</span>
          <span class="delta" [class.pos]="(kpis?.adherenceDelta ?? 0) >= 0">
            {{ (kpis?.adherenceDelta ?? 0) > 0 ? '+' : '' }}{{ kpis?.adherenceDelta }}%
          </span>
        </div>
        <div class="sub">{{ kpis?.daysCompleted }}/{{ kpis?.daysTotal }} días</div>
      </fc-card>

      <fc-card variant="kpi">
        <span class="label">Peso Actual</span>
        <div class="value-row">
          <span class="value">{{ kpis?.currentWeight != null ? (kpis?.currentWeight | number:'1.0-1') + 'kg' : '---' }}</span>
          @if (kpis?.weightDelta != null) {
            <span class="delta" [class.pos]="(kpis?.weightDelta ?? 0) < 0">
              {{ (kpis?.weightDelta ?? 0) > 0 ? '↑' : '↓' }}
              {{ kpis?.weightDelta | number:'1.0-1' }}kg
            </span>
          }
        </div>
        <div class="sub">Últimos 30 días</div>
      </fc-card>
      <fc-card variant="kpi">
        <span class="label">Racha</span>
        <div class="value-row">
          <span class="value">{{ kpis?.currentStreak }}</span>
        </div>
        <div class="sub">Entrenamientos seguidos</div>
      </fc-card>

      <fc-card variant="kpi" [class.alert]="isInactive()">
        <span class="label">Última Actividad</span>
        <div class="value-row">
          <span class="value">{{ kpis?.lastWorkoutDate ? (kpis?.lastWorkoutDate | date:'d MMM') : '---' }}</span>
          @if (isInactive()) {
            <span class="alert-tag">INACTIVO</span>
          }
        </div>
        <div class="sub">{{ inactiveDays() }} días sin log</div>
      </fc-card>

      <!-- Weight Evolution Chart -->
      <fc-card class="chart-section">
        <app-weight-chart [entries]="weightHistory" />
      </fc-card>

      <!-- Weekly Calendar -->
      <fc-card class="calendar-section">
        <h3>Actividad Semanal</h3>
        <div class="week-row">
          @for (day of weekDays; track day.label) {
            <div class="day-col" [class]="day.status">
              <span class="day-label">{{ day.label }}</span>
              <div class="dot"></div>
            </div>
          }
        </div>
      </fc-card>

      <!-- Best Lifts -->
      <fc-card class="lifts-section">
        <h3>Mejores Marcas</h3>
        <div class="lifts-list">
          @for (ex of exerciseProgress; track ex.name) {
            <div class="lift-item">
              <div class="lift-info">
                <span class="name">{{ ex.name }}</span>
                <span class="meta">hace {{ ex.daysAgo }} días</span>
              </div>
              <div class="lift-val">
                <span class="weight">{{ ex.bestWeight }}kg</span>
                <span class="delta" [class.pos]="ex.delta > 0">
                  {{ ex.delta > 0 ? '↑' : '' }}{{ ex.delta }}
                </span>
              </div>
            </div>
          } @empty {
            <p class="empty">No hay ejercicios registrados</p>
          }
        </div>
      </fc-card>
    </div>
  `,
  styles: [`
    .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; padding: 16px; }
    
    .label { color: var(--text-muted); font-size: 13px; font-weight: 500; display: block; margin-bottom: 8px; }
    .value-row { display: flex; align-items: baseline; gap: 8px; margin-bottom: 4px; }
    .value { font-size: 28px; font-weight: 800; color: var(--text); }
    .delta { font-size: 13px; font-weight: 600; padding: 2px 6px; border-radius: 6px; background: var(--surface-2); color: var(--text-muted); border: 1px solid var(--border); }
    .pos { color: var(--accent-text); background: var(--accent-subtle); border-color: rgba(16, 185, 129, 0.3); }
    .neg { color: var(--danger-text); background: var(--danger-subtle); border-color: rgba(239, 68, 68, 0.3); }
    .sub { color: var(--text-muted); font-size: 12px; }

    fc-card.alert { border-color: rgba(231, 76, 60, 0.3); background: rgba(231, 76, 60, 0.05); }
    .alert-tag { background: #E74C3C; color: white; padding: 2px 8px; border-radius: 6px; font-size: var(--font-size-xs, 0.75rem); font-weight: 800; margin-left: 8px; }
    .alert .value { color: #E74C3C; }
    .alert .label { color: rgba(231, 76, 60, 0.8); }

    fc-card.chart-section, fc-card.calendar-section, fc-card.lifts-section { grid-column: span 2; }
    h3 { margin: 0 0 16px 0; font-size: 16px; font-weight: 700; color: var(--text); }

    .week-row { display: flex; justify-content: space-between; }
    .day-col { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .day-label { font-size: 12px; color: var(--text-muted); font-weight: 600; }
    .dot { width: 32px; height: 32px; border-radius: 10px; background: var(--surface-2); border: 1px solid var(--border); transition: 0.3s; }
    
    .done .dot { background: var(--accent); border-color: var(--accent-text); box-shadow: 0 0 12px rgba(16, 185, 129, 0.3); }
    .missed .dot { background: rgba(231, 76, 60, 0.2); border-color: rgba(231, 76, 60, 0.3); }
    .done .day-label { color: var(--accent-text); }

    .lifts-list { display: flex; flex-direction: column; gap: 12px; }
    .lift-item { display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--surface-2); border: 1px solid var(--border); border-radius: 12px; }
    .lift-info { display: flex; flex-direction: column; }
    .name { font-weight: 600; color: var(--text); }
    .meta { font-size: var(--font-size-xs, 0.75rem); color: var(--text-muted); }
    .lift-val { text-align: right; }
    .weight { font-weight: 800; color: var(--text); display: block; }
    .unit { font-size: 14px; color: var(--text-muted); margin-left: 4px; }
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
    return Math.floor(diff / 86400000);
  }

  isInactive(): boolean {
    return this.inactiveDays() >= 5;
  }
}
