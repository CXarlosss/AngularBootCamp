import { Component, Input, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProgressStore } from '../../../../../state/progress.store';
import { ProgressChartComponent } from '../../../../../shared/components/progress-chart/progress-chart.component';

@Component({
  selector: 'app-client-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ProgressChartComponent],
  template: `
    <div class="progress-tab-wrap">
      <section class="section-card">
        <div class="section-header">
          <h2>Evolución de rendimiento</h2>
          <div class="chart-controls">
            <select
              (change)="onExerciseChange($event)"
              class="select-ex"
              aria-label="Seleccionar ejercicio"
            >
              @for (ex of progressStore.exercises(); track ex.name) {
                <option [value]="ex.name">{{ ex.name }}</option>
              }
            </select>
            <div class="metric-tabs" role="tablist" aria-label="Métrica del gráfico">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="metric() === 'estimated1RM'"
                [class.active]="metric() === 'estimated1RM'"
                (click)="metric.set('estimated1RM')"
              >
                1RM Est.
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="metric() === 'maxWeight'"
                [class.active]="metric() === 'maxWeight'"
                (click)="metric.set('maxWeight')"
              >
                Peso Máx.
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="metric() === 'totalVol'"
                [class.active]="metric() === 'totalVol'"
                (click)="metric.set('totalVol')"
              >
                Volumen
              </button>
            </div>
          </div>
        </div>

        <div class="chart-stage">
          @if (progressStore.selectedExercise()) {
            <fc-progress-chart
              [exercise]="progressStore.selectedExercise()"
              [metric]="metric()"
            />
          } @else {
            <p class="empty-msg">Este cliente aún no tiene datos de entrenamiento registrados.</p>
          }
        </div>
      </section>

      <section class="section-card">
        <h3>Historial de récords</h3>
        <div class="records-list">
          @if (progressStore.selectedExercise(); as ex) {
            @for (dp of ex.dataPoints; track dp.date.getTime()) {
              <div class="record-row">
                <span class="date tabular-nums">{{ dp.date | date:'dd MMM yyyy' }}</span>
                <span class="val tabular-nums" title="Peso Máximo">Máx: {{ dp.maxWeight }} kg</span>
                <span class="val tabular-nums" title="1RM Estimado">1RM: {{ dp.estimated1RM }} kg</span>
              </div>
            }
          } @else {
            <p class="empty-msg">Sin récords registrados.</p>
          }
        </div>
      </section>
    </div>
  `,
  styles: [`
    .progress-tab-wrap {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .section-card {
      background: var(--surface);
      border: 1px solid var(--border);
      padding: var(--space-4);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--space-4);
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    h2, h3 {
      margin: 0;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .chart-controls {
      display: flex;
      flex-wrap: wrap;
      gap: var(--touch-target-gap, 8px);
      align-items: center;
      width: 100%;
    }

    @media (min-width: 768px) {
      .chart-controls {
        width: auto;
      }
    }

    .select-ex {
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md);
      font-family: inherit;
      font-size: var(--input-font-size, 1rem);
      min-height: var(--touch-target-min, 44px);
      max-width: 100%;
    }

    .select-ex:focus-visible,
    .metric-tabs button:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .metric-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: var(--space-1);
      gap: var(--touch-target-gap, 8px);
      border-radius: var(--radius-md);
      flex: 1;
    }

    .metric-tabs button {
      background: transparent;
      border: none;
      color: var(--text-muted);
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-sm);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
    }

    .metric-tabs button.active {
      background: var(--accent);
      color: var(--accent-contrast);
    }

    .chart-stage {
      width: 100%;
      position: relative;
    }

    .records-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      margin-top: var(--space-3);
    }

    .record-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-2);
      padding: var(--space-3);
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
    }

    .date {
      color: var(--text-subtle);
      flex: 1;
    }

    .val {
      font-weight: var(--font-weight-bold);
      color: var(--accent-text);
    }

    .empty-msg {
      color: var(--text-subtle);
      font-size: var(--font-size-sm);
      text-align: center;
      padding: var(--space-6) var(--space-4);
      margin: 0;
    }
  `]
})
export class ClientProgressComponent implements OnInit {
  @Input() clientId!: string;
  progressStore = inject(ProgressStore);
  metric = signal<'maxWeight' | 'estimated1RM' | 'totalVol'>('estimated1RM');

  ngOnInit() {
    if (this.clientId) {
      this.progressStore.load(this.clientId);
    }
  }

  onExerciseChange(event: Event) {
    const val = (event.target as HTMLSelectElement).value;
    this.progressStore.selectExercise(val);
  }
}
