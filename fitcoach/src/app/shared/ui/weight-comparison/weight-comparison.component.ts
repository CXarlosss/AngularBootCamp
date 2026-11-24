import { Component, Input, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ExerciseHistoryContext } from '../../../core/services/exercise-history.service';
import { FcIconComponent } from '../../components/icon/fc-icon.component';

@Component({
  selector: 'fc-weight-comparison',
  standalone: true,
  imports: [CommonModule, DatePipe, FcIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (history && (history.thisWeek || history.lastWeek)) {
      <div class="weight-comparison-container">
        <div class="wc-top-row">
          <div class="wc-heading-group">
            <span class="wc-kicker">Comparativa semanal</span>
          </div>

          <!-- Progression Badge -->
          <div class="progression-badge tabular-nums" [ngClass]="getProgressionClass()">
            <span class="progression-icon" aria-hidden="true">
              @if (history.progressionKg > 0) {
                <fc-icon name="trending-up" [size]="14" aria-hidden="true"></fc-icon>
              } @else {
                <fc-icon name="arrow-right" [size]="14" aria-hidden="true"></fc-icon>
              }
            </span>
            <span class="progression-text">{{ getProgressionText() }}</span>
          </div>
        </div>

        <!-- Sparkline 4 weeks -->
        @if (sparklinePoints()) {
          <div class="sparkline-section" aria-hidden="true">
            <svg viewBox="0 0 100 30" class="sparkline-svg" preserveAspectRatio="none">
              <path [attr.d]="sparklineArea()" class="sparkline-area" />
              <path [attr.d]="sparklinePoints()" class="sparkline-path" />
            </svg>
          </div>
        }

        <!-- Side by Side Comparison -->
        <div class="comparison-grid">
          <!-- Last Week -->
          <div class="comparison-col" [class.dimmed]="!history.lastWeek">
            <h3 class="col-title">Anterior</h3>
            <span class="col-date">{{ history.lastWeek?.weekLabel || '--' }}</span>

            <div class="sets-list">
              @for (set of history.lastWeek?.sets; track set.id; let i = $index) {
                <div class="set-row">
                  <span class="set-num tabular-nums">S{{ i + 1 }}</span>
                  <span class="set-val tabular-nums">{{ set.weightKg }}kg × {{ set.repsDone }}</span>
                </div>
              } @empty {
                <div class="set-row empty">Sin registro</div>
              }
            </div>

            <div class="col-footer tabular-nums">
              <div class="footer-metric">
                <fc-icon name="dumbbell" [size]="13" aria-hidden="true"></fc-icon>
                <span>Máx: {{ history.lastWeek?.maxWeight || 0 }}kg</span>
              </div>
              <div class="footer-metric">
                <fc-icon name="clipboard-list" [size]="13" aria-hidden="true"></fc-icon>
                <span>Vol: {{ history.lastWeek?.totalVolume || 0 }}kg</span>
              </div>
            </div>
          </div>

          <!-- Divider -->
          <div class="comparison-divider" aria-hidden="true"></div>

          <!-- This Week -->
          <div class="comparison-col active">
            <h3 class="col-title highlight">Actual</h3>
            <span class="col-date">{{ history.thisWeek?.weekLabel || '--' }}</span>

            <div class="sets-list">
              @for (set of history.thisWeek?.sets; track set.id; let i = $index) {
                <div class="set-row" [class.is-pr]="isSetPR(set)">
                  <span class="set-num tabular-nums">S{{ i + 1 }}</span>
                  <span class="set-val tabular-nums">{{ set.weightKg }}kg × {{ set.repsDone }}</span>
                  @if (isSetPR(set)) {
                    <span class="pr-star" aria-label="Récord personal" role="img">
                      <fc-icon name="sparkles" [size]="13" aria-hidden="true"></fc-icon>
                    </span>
                  }
                </div>
              } @empty {
                <div class="set-row empty">Pendiente</div>
              }
            </div>

            <div class="col-footer highlight tabular-nums">
              <div class="footer-metric">
                <fc-icon name="dumbbell" [size]="13" aria-hidden="true"></fc-icon>
                <span>Máx: {{ history.thisWeek?.maxWeight || 0 }}kg</span>
              </div>
              <div class="footer-metric">
                <fc-icon name="clipboard-list" [size]="13" aria-hidden="true"></fc-icon>
                <span>Vol: {{ history.thisWeek?.totalVolume || 0 }}kg</span>
              </div>
            </div>
          </div>
        </div>

        <!-- PR Badge -->
        @if (history.pr) {
          <div class="pr-badge">
            <div class="pr-content">
              <span class="crown" aria-hidden="true">
                <fc-icon name="award" [size]="18" aria-hidden="true"></fc-icon>
              </span>
              <div class="pr-details">
                <span class="pr-title">Récord Personal</span>
                <span class="pr-value tabular-nums">
                  {{ history.pr.weight }}kg × {{ history.pr.reps }}
                  <span class="pr-date">({{ history.pr.date | date:'dd MMM' }})</span>
                </span>
              </div>
            </div>
          </div>
        }

        <!-- Motivational Feedback -->
        @if (history.progressionKg > 0) {
          <div class="feedback-banner tabular-nums">
            <fc-icon name="flame" [size]="16" aria-hidden="true"></fc-icon>
            <span>Has subido {{ history.progressionKg }}kg respecto a tu última sesión</span>
          </div>
        }
      </div>
    }
  `,
  styleUrls: ['./weight-comparison.component.css']
})
export class WeightComparisonComponent {
  private _history = signal<ExerciseHistoryContext | null>(null);

  @Input() set history(val: ExerciseHistoryContext | null) {
    this._history.set(val);
  }
  get history(): ExerciseHistoryContext | null {
    return this._history();
  }

  sparklinePoints = computed(() => {
    const h = this._history();
    if (!h || !h.sparklineData || h.sparklineData.length < 2) return null;
    
    const data = h.sparklineData;
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1; // Prevent division by zero
    
    // Scale points to 100x30 SVG box
    // X goes 0 to 100, Y goes 30 (bottom) to 0 (top)
    const points = data.map((val, i) => {
      const x = (i / (data.length - 1)) * 100;
      const y = 30 - ((val - min) / range) * 20 - 5; // Add some padding top/bottom
      return `${x},${y}`;
    });

    return `M ${points.join(' L ')}`;
  });

  sparklineArea = computed(() => {
    const path = this.sparklinePoints();
    if (!path) return null;
    return `${path} L 100,30 L 0,30 Z`;
  });

  getProgressionClass(): string {
    if (!this.history) return 'neutral';
    if (this.history.progressionKg > 0) return 'positive';
    if (this.history.progressionKg < 0) return 'negative';
    return 'neutral';
  }

  getProgressionIcon(): string {
    if (!this.history) return '→';
    if (this.history.progressionKg > 0) return '📈';
    if (this.history.progressionKg < 0) return '📉';
    return '→';
  }

  getProgressionText(): string {
    if (!this.history) return 'Mantenido';
    if (this.history.progressionKg > 0) return `+${this.history.progressionKg}kg`;
    if (this.history.progressionKg < 0) return `${this.history.progressionKg}kg`;
    return 'Mantenido';
  }

  isSetPR(set: any): boolean {
    if (!this.history?.pr) return false;
    return set.weightKg === this.history.pr.weight && set.repsDone === this.history.pr.reps;
  }
}
