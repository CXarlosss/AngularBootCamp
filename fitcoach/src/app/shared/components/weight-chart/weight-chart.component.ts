import {
  Component, Input, AfterViewInit,
  ElementRef, ViewChild, OnChanges, signal, effect
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';

export interface WeightEntry {
  recorded_at: string;
  weight_kg: number;
}

@Component({
  selector: 'app-weight-chart',
  standalone: true,
  imports: [CommonModule, DecimalPipe],
  template: `
    <div class="chart-wrap" role="img" [attr.aria-label]="accessibleLabel()">
      <div class="chart-header" aria-hidden="true">
        <span class="chart-title">Evolución de peso</span>
        @if (entries.length > 0) {
          <span class="chart-delta" [class.down]="totalDelta() < 0" [class.up]="totalDelta() > 0">
            {{ totalDelta() > 0 ? '↑' : '↓' }} {{ absDelta() | number:'1.1-1' }} kg total
          </span>
        }
      </div>
      @if (entries.length < 2) {
        <div class="no-data">Sin suficientes registros de peso</div>
      } @else {
        <div class="canvas-container" aria-hidden="true">
          <canvas #chart></canvas>
        </div>
        <div class="x-labels" aria-hidden="true">
          @for (label of xLabels(); track label.x) {
            <span [style.left.px]="label.x">{{ label.text }}</span>
          }
        </div>
        <table class="sr-only">
          <caption>Historial de evolución de peso corporal</caption>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Peso registrado</th>
            </tr>
          </thead>
          <tbody>
            @for (entry of entries; track entry.recorded_at) {
              <tr>
                <td>{{ formatDate(entry.recorded_at) }}</td>
                <td>{{ entry.weight_kg }} kg</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      max-width: 100%;
      overflow: hidden;
    }

    .chart-wrap {
      padding: var(--space-1) 0 var(--space-2);
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      overflow: hidden;
    }

    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      margin-bottom: var(--space-3);
    }

    .chart-title {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      font-weight: var(--font-weight-bold);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .chart-delta {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      font-variant-numeric: tabular-nums;
    }

    .chart-delta.down { color: var(--accent-text); }
    .chart-delta.up   { color: var(--danger-text); }

    .canvas-container {
      position: relative;
      height: 110px;
      width: 100%;
      max-width: 100%;
      overflow: hidden;
    }

    canvas {
      width: 100%;
      height: 100%;
      display: block;
    }

    .x-labels {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      margin-top: var(--space-2);
      width: 100%;
    }

    .x-labels span {
      position: static !important;
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      font-weight: var(--font-weight-semibold);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .no-data {
      font-size: var(--font-size-sm);
      color: var(--text-subtle);
      padding: var(--space-8) var(--space-4);
      text-align: center;
      border: 1px dashed var(--border);
      border-radius: var(--radius-md);
    }
  `]
})
export class WeightChartComponent implements AfterViewInit, OnChanges {
  @Input({ required: true }) entries: WeightEntry[] = [];
  @ViewChild('chart') canvasRef!: ElementRef<HTMLCanvasElement>;

  xLabels = signal<{ x: number; text: string }[]>([]);
  totalDelta = signal(0);
  absDelta = signal(0);

  formatDate(dateStr: string): string {
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return dateStr;
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${dt.getDate()} ${months[dt.getMonth()]}`;
  }

  accessibleLabel(): string {
    if (this.entries.length < 2) {
      return 'Gráfico de evolución de peso: sin suficientes registros';
    }
    const first = this.entries[0];
    const last = this.entries[this.entries.length - 1];
    const delta = this.totalDelta();
    const direction = delta > 0 ? 'aumento' : delta < 0 ? 'reducción' : 'sin variación';
    return `Gráfico de evolución de peso corporal desde ${this.formatDate(first.recorded_at)} (${first.weight_kg} kg) hasta ${this.formatDate(last.recorded_at)} (${last.weight_kg} kg). Variación total: ${direction} de ${Math.abs(delta).toFixed(1)} kg.`;
  }

  constructor() {
    // Redraw on window resize
    effect(() => {
      // This is a placeholder if we wanted to react to signal changes, 
      // but we use ngOnChanges and AfterViewInit
    });
  }

  ngAfterViewInit() { this.draw(); }
  ngOnChanges() { this.draw(); }

  private draw() {
    if (this.entries.length < 2 || !this.canvasRef) return;

    const data = this.entries;
    const canvas = this.canvasRef.nativeElement;
    const dpr = window.devicePixelRatio || 1;
    
    // Get dimensions from container
    const W = canvas.parentElement?.clientWidth || canvas.offsetWidth;
    const H = 100;
    
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);

    const weights = data.map(e => e.weight_kg);
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    
    // Padding and range adjustment
    const range = maxW - minW || 2;
    const paddingVal = range * 0.2 || 1;
    const yMin = minW - paddingVal;
    const yMax = maxW + paddingVal;

    const PAD = { top: 15, right: 20, bottom: 10, left: 20 };

    const toX = (i: number) =>
      PAD.left + (i / (data.length - 1)) * (W - PAD.left - PAD.right);
    const toY = (w: number) =>
      PAD.top + (1 - (w - yMin) / (yMax - yMin)) * (H - PAD.top - PAD.bottom);

    // Clear
    ctx.clearRect(0, 0, W, H);

    const computedStyle = getComputedStyle(canvas);
    const accentColor = computedStyle.getPropertyValue('--accent').trim() || 'var(--accent)';
    const isDark = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') !== 'light';

    // Area Gradient
    const gradient = ctx.createLinearGradient(0, PAD.top, 0, H);
    gradient.addColorStop(0, isDark ? 'rgba(15, 110, 86, 0.28)' : 'rgba(15, 110, 86, 0.15)');
    gradient.addColorStop(1, 'rgba(15, 110, 86, 0)');

    ctx.beginPath();
    ctx.moveTo(toX(0), toY(weights[0]));
    for (let i = 1; i < weights.length; i++) {
      const x = toX(i);
      const y = toY(weights[i]);
      const prevX = toX(i - 1);
      const prevY = toY(weights[i - 1]);
      const cpX = (prevX + x) / 2;
      ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
    }
    ctx.lineTo(toX(weights.length - 1), H);
    ctx.lineTo(toX(0), H);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(weights[0]));
    for (let i = 1; i < weights.length; i++) {
      const x = toX(i);
      const y = toY(weights[i]);
      const prevX = toX(i - 1);
      const prevY = toY(weights[i - 1]);
      const cpX = (prevX + x) / 2;
      ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Points (only first and last, and maybe some in between)
    const drawPoint = (i: number) => {
      const x = toX(i);
      const y = toY(weights[i]);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#ffffff' : '#f8fafc';
      ctx.fill();
    };

    drawPoint(0);
    drawPoint(data.length - 1);

    // Labels X
    const months = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const fmt = (d: string) => {
      const dt = new Date(d);
      return `${dt.getDate()} ${months[dt.getMonth()]}`;
    };

    const labelIndices = [0, Math.floor(data.length / 2), data.length - 1];
    const uniqueIndices = [...new Set(labelIndices)];
    
    this.xLabels.set(uniqueIndices.map(i => ({ x: toX(i), text: fmt(data[i].recorded_at) })));
    
    const dValue = weights[weights.length - 1] - weights[0];
    this.totalDelta.set(dValue);
    this.absDelta.set(Math.abs(dValue));
  }
}
