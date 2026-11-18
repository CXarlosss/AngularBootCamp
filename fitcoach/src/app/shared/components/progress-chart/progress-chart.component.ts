import {
  Component, input, effect, computed,
  ElementRef, ViewChild,
  ChangeDetectionStrategy, AfterViewInit, OnDestroy,
  NgZone, inject, signal
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  Chart,
  LineElement,
  PointElement,
  LineController,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { ExerciseProgress } from '../../../state/progress.store';
import { ChartThemeService } from '../../../core/services/chart-theme.service';

Chart.register(
  LineElement,
  PointElement,
  LineController,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  annotationPlugin
);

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
        <canvas #chartCanvas aria-hidden="true"></canvas>
        @if (prValue() > 0) {
          <div class="chart-pr-badge" aria-hidden="true">
            <span class="pr-dot"></span>
            <span>{{ metric() === 'totalVol' ? 'Máx: ' + (prValue() | number:'1.0-0') : 'PR: ' + prValue() + 'kg' }}</span>
          </div>
        }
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
    .chart-premium-wrap {
      position: relative;
      width: 100%;
      height: 280px;
      margin-top: 14px;
      box-sizing: border-box;
    }

    .no-chart-data {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--text-muted, #94a3b8);
      font-size: 13px;
      border: 1px dashed var(--border, rgba(255,255,255,0.08));
      border-radius: var(--radius-md, 12px);
    }

    .chart-pr-badge {
      position: absolute;
      top: 8px;
      right: 12px;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: var(--pr-badge-bg, rgba(251,191,36,0.1));
      border: 1px solid var(--pr-badge-border, rgba(251,191,36,0.2));
      border-radius: 20px;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 700;
      color: var(--pr-badge-color, #fbbf24);
      backdrop-filter: blur(8px);
      animation: prBadgeEnter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      animation-delay: 0.8s;
      opacity: 0;
      pointer-events: none;
      z-index: 2;
    }

    @keyframes prBadgeEnter {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .pr-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      box-shadow: 0 0 6px currentColor;
    }

    @media (max-width: 480px) {
      .chart-premium-wrap {
        height: 230px;
        margin-top: 10px;
      }

      .chart-pr-badge {
        top: 4px;
        right: 6px;
        font-size: 11px;
        padding: 3px 8px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .chart-pr-badge {
        animation: none;
        opacity: 1;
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
                    display: true,
                    content: `PR ${pr}kg`,
                    position: 'end',
                    backgroundColor: tokens.prLabelBg,
                    color: tokens.prLabelColor,
                    font: { size: 10, weight: 'bold' },
                    borderRadius: 8,
                    padding: { x: 8, y: 4 }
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
            display: true,
            content: `PR ${pr}kg`,
            position: 'end',
            backgroundColor: this.themeSvc.tokens().prLabelBg,
            color: this.themeSvc.tokens().prLabelColor,
            font: { size: 10, weight: 'bold' },
            borderRadius: 8,
            padding: { x: 8, y: 4 }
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
