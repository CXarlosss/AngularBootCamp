import {
  Component, input, effect, computed,
  ElementRef, ViewChild,
  ChangeDetectionStrategy, AfterViewInit, OnDestroy,
  NgZone, inject, signal
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Chart } from '../../charts/chart-setup';
import { ExerciseProgress } from '../../../state/progress.store';
import { ChartThemeService } from '../../../core/services/chart-theme.service';

interface ChartTableRow {
  date: string;
  formattedDate: string;
  value: number;
  reps: number | null;
}

@Component({
  selector: 'fc-progress-chart',
  standalone: true,
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart-premium-wrap" role="img" [attr.aria-label]="accessibleLabel()">
      @if (hasData()) {
        @if (prValue() > 0) {
          <div class="chart-meta-bar" aria-hidden="true">
            <span class="chart-pr-badge">
              <span class="pr-dot"></span>
              <span>{{ metric() === 'totalVol' ? 'Máx: ' + (prValue() | number:'1.0-0') : 'PR: ' + prValue() + 'kg' }}</span>
            </span>
          </div>
        }
        <div class="chart-canvas-stage">
          <canvas #chartCanvas aria-hidden="true"></canvas>
        </div>
      } @else {
        <div class="no-chart-data">
          <span>Sin registros suficientes para este ejercicio</span>
        </div>
      }
      <table class="sr-only">
        <caption>Historial de {{ exercise()?.name || 'ejercicio' }} - {{ metricLabel() }}</caption>
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">{{ metricLabel() }}</th>
            <th scope="col">Repeticiones</th>
          </tr>
        </thead>
        <tbody>
          @for (row of tableRows(); track ($index + '-' + row.date)) {
            <tr>
              <td>{{ row.formattedDate }}</td>
              <td>{{ row.value }}</td>
              <td>{{ row.reps ?? '-' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      max-width: 100%;
      overflow: hidden;
    }

    .chart-premium-wrap {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      width: 100%;
      max-width: 100%;
      margin-top: var(--space-3);
      box-sizing: border-box;
      overflow: hidden;
    }

    .chart-meta-bar {
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }

    .chart-canvas-stage {
      position: relative;
      width: 100%;
      height: 240px;
      box-sizing: border-box;
    }

    .no-chart-data {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 220px;
      color: var(--text-subtle);
      font-size: var(--font-size-sm);
      border: 1px dashed var(--border);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      text-align: center;
    }

    .chart-pr-badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1-5);
      padding: var(--space-1) var(--space-2-5);
      background: var(--badge-warning-bg);
      border: 1px solid var(--badge-warning-text);
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      color: var(--badge-warning-text);
      font-variant-numeric: tabular-nums;
      pointer-events: none;
    }

    .pr-dot {
      width: 6px;
      height: 6px;
      border-radius: var(--radius-full);
      background: currentColor;
    }

    @media (max-width: 480px) {
      .chart-premium-wrap {
        margin-top: var(--space-2);
      }

      .chart-canvas-stage {
        height: 205px;
      }
    }
  `]
})
export class ProgressChartComponent implements AfterViewInit, OnDestroy {
  exercise = input.required<ExerciseProgress | null>();
  metric = input<'maxWeight' | 'estimated1RM' | 'totalVol'>('estimated1RM');

  @ViewChild('chartCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private chart: any = null;
  private themeSvc = inject(ChartThemeService);
  prValue = signal(0);

  hasData = computed(() => {
    const ex = this.exercise();
    if (!ex) return false;
    const history = (ex as any).dataPoints || (ex as any).history || [];
    return history.length > 0;
  });

  metricLabel = computed(() => {
    const map: Record<string, string> = {
      maxWeight: 'Carga máxima',
      estimated1RM: '1RM Estimado',
      totalVol: 'Volumen total'
    };
    return map[this.metric()] || 'Progreso';
  });

  tableRows = computed<ChartTableRow[]>(() => {
    const ex = this.exercise();
    if (!ex) return [];
    const history = (ex as any).dataPoints || (ex as any).history || [];
    return [...history]
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((entry: any) => {
        const d = new Date(entry.date);
        const formattedDate = !isNaN(d.getTime())
          ? d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
          : String(entry.date);
        let val = 0;
        if (this.metric() === 'maxWeight') val = entry.maxWeight ?? entry.weight ?? 0;
        else if (this.metric() === 'totalVol') val = entry.totalVol ?? 0;
        else val = entry.estimated1RM ?? entry.maxWeight ?? entry.weight ?? 0;
        return {
          date: String(entry.date),
          formattedDate,
          value: val,
          reps: entry.reps ?? null
        };
      });
  });

  accessibleLabel = computed(() => {
    const ex = this.exercise();
    const name = ex?.name || 'ejercicio';
    const label = this.metricLabel();
    const pr = this.prValue();
    const count = this.tableRows().length;
    return `Gráfico de ${label} para ${name}. ${count} registros históricos.${pr > 0 ? ` Mejor marca: ${pr}.` : ''}`;
  });

  constructor(private ngZone: NgZone) {
    effect(() => {
      const ex = this.exercise();
      const m = this.metric();
      if (ex && this.hasData()) {
        if (this.chart) {
          this._updateChart(ex);
        } else if (this.canvasRef?.nativeElement) {
          this._initChart(ex);
        }
      }
    });

    // Reaccionar a cambios de tema
    effect(() => {
      this.themeSvc.tokens();
      if (this.chart) {
        this._applyTheme();
      }
    });
  }

  ngAfterViewInit(): void {
    const ex = this.exercise();
    if (ex && this.hasData()) this._initChart(ex);
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private _initChart(exercise: ExerciseProgress) {
    if (!this.canvasRef?.nativeElement) return;
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }

    const tokens = this.themeSvc.tokens();
    const data = this._prepareData(exercise);
    const pr = this._calculatePR(data);
    this.prValue.set(pr);

    this.ngZone.runOutsideAngular(() => {
      this.chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: data.labels,
          datasets: [{
            label: this.metricLabel(),
            data: data.values,
            borderColor: tokens.lineColor,
            borderWidth: tokens.lineWidth,
            backgroundColor: (context: any) => {
              const chart = context.chart;
              const { ctx: c, chartArea } = chart;
              if (!chartArea) return tokens.areaGradientStart;
              return this.themeSvc.createAreaGradient(c, chartArea);
            },
            fill: true,
            tension: 0.4,
            pointBackgroundColor: tokens.pointColor,
            pointBorderColor: 'transparent',
            pointBorderWidth: 0,
            pointRadius: 4,
            pointHoverBackgroundColor: tokens.pointHoverColor,
            pointHoverBorderColor: tokens.pointHoverBorderColor,
            pointHoverBorderWidth: tokens.pointHoverBorderWidth,
            pointHoverRadius: tokens.pointHoverRadius,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false,
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              enabled: true,
              backgroundColor: tokens.tooltipBg,
              titleColor: tokens.tooltipTitle,
              bodyColor: tokens.tooltipText,
              borderColor: tokens.tooltipBorder,
              borderWidth: 1,
              cornerRadius: 12,
              padding: 14,
              titleFont: { size: 13, weight: 'bold', family: 'inherit' },
              bodyFont: { size: 12, weight: 'normal', family: 'inherit' },
              displayColors: false,
              callbacks: {
                title: (items: any[]) => {
                  const idx = items[0]?.dataIndex ?? 0;
                  const raw = data.rawEntries[idx];
                  if (raw?.date) {
                    const d = new Date(raw.date);
                    if (!isNaN(d.getTime())) {
                      return d.toLocaleDateString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      });
                    }
                  }
                  return items[0]?.label || '';
                },
                label: (item: any) => {
                  if (this.metric() === 'totalVol') {
                    return `📦 ${Number(item.raw).toLocaleString('es-ES')} kg·vol`;
                  }
                  return `🏋️ ${item.raw} kg`;
                },
                afterLabel: (item: any) => {
                  const idx = item.dataIndex;
                  const entry = data.rawEntries[idx];
                  if (entry?.reps) return `💪 ${entry.reps} reps`;
                  return '';
                }
              }
            },
            annotation: {
              annotations: (pr > 0 && this.metric() !== 'totalVol') ? {
                prLine: {
                  type: 'line',
                  yMin: pr,
                  yMax: pr,
                  borderColor: tokens.prLineColor,
                  borderWidth: 2,
                  borderDash: [6, 6],
                  label: {
                    display: false
                  }
                }
              } : {}
            }
          },
          scales: {
            x: {
              grid: {
                color: tokens.gridColor,
              },
              ticks: {
                color: tokens.tickColor,
                font: { size: 10, family: 'inherit' },
                maxRotation: 0,
                autoSkip: true,
                maxTicksLimit: 6
              },
              border: { display: false }
            },
            y: {
              grid: {
                color: tokens.gridColor,
              },
              ticks: {
                color: tokens.tickColor,
                font: { size: 10, family: 'inherit' },
                callback: (val: any) => {
                  if (this.metric() === 'totalVol') {
                    return val >= 1000 ? (val / 1000).toFixed(1) + 'k' : String(val);
                  }
                  return val + 'kg';
                }
              },
              border: { display: false },
              beginAtZero: false
            }
          },
          animation: (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) ? false : {
            duration: 800,
            easing: 'easeOutQuart'
          }
        }
      });
    });
  }

  private _updateChart(exercise: ExerciseProgress) {
    if (!this.chart) return;
    const data = this._prepareData(exercise);
    const pr = this._calculatePR(data);
    this.prValue.set(pr);

    this.chart.data.labels = data.labels;
    this.chart.data.datasets[0].data = data.values;
    this.chart.data.datasets[0].label = this.metricLabel();

    // Actualizar anotación PR
    if (this.chart.options.plugins?.annotation) {
      this.chart.options.plugins.annotation.annotations = (pr > 0 && this.metric() !== 'totalVol') ? {
        prLine: {
          type: 'line',
          yMin: pr,
          yMax: pr,
          borderColor: this.themeSvc.tokens().prLineColor,
          borderWidth: 2,
          borderDash: [6, 6],
          label: {
            display: false
          }
        }
      } : {};
    }

    const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    this.chart.update(prefersReducedMotion ? 'none' : 'active');
  }

  private _applyTheme() {
    if (!this.chart) return;
    const tokens = this.themeSvc.tokens();
    const ds = this.chart.data.datasets[0];
    const opts = this.chart.options;

    ds.borderColor = tokens.lineColor;
    ds.pointBackgroundColor = tokens.pointColor;
    ds.pointHoverBackgroundColor = tokens.pointHoverColor;
    ds.pointHoverBorderColor = tokens.pointHoverBorderColor;

    if (opts.plugins?.tooltip) {
      opts.plugins.tooltip.backgroundColor = tokens.tooltipBg;
      opts.plugins.tooltip.titleColor = tokens.tooltipTitle;
      opts.plugins.tooltip.bodyColor = tokens.tooltipText;
      opts.plugins.tooltip.borderColor = tokens.tooltipBorder;
    }
    if (opts.scales?.x) {
      opts.scales.x.grid.color = tokens.gridColor;
      opts.scales.x.ticks.color = tokens.tickColor;
    }
    if (opts.scales?.y) {
      opts.scales.y.grid.color = tokens.gridColor;
      opts.scales.y.ticks.color = tokens.tickColor;
    }

    this.chart.update('none');
  }

  private _prepareData(ex: ExerciseProgress) {
    const history = (ex as any).dataPoints || (ex as any).history || [];
    const sorted = [...history].sort((a: any, b: any) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    return {
      labels: sorted.map((h: any) => {
        const d = new Date(h.date);
        return !isNaN(d.getTime()) 
          ? d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) 
          : String(h.date);
      }),
      values: sorted.map((h: any) => {
        if (this.metric() === 'maxWeight') return h.maxWeight || h.weight || 0;
        if (this.metric() === 'totalVol') return h.totalVol || 0;
        return h.estimated1RM || h.maxWeight || h.weight || 0;
      }),
      rawEntries: sorted
    };
  }

  private _calculatePR(data: any): number {
    if (!data.values.length) return 0;
    return Math.max(...data.values);
  }
}
