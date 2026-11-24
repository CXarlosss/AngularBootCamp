import { Component, ChangeDetectionStrategy, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeightSuggestion } from '../../../core/services/weight-suggestion.service';
import { FcIconComponent } from '../../components/icon/fc-icon.component';

@Component({
  selector: 'fc-weight-suggestion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    @if (suggestion(); as s) {
      @if (compact()) {
        <div class="ws-inline" [class]="'ws-' + s.progressionType">
          <div class="ws-inline-main">
            <span class="ws-inline-icon" aria-hidden="true">
              <fc-icon name="zap" [size]="16" aria-hidden="true"></fc-icon>
            </span>

            <div class="ws-inline-copy">
              <span class="ws-inline-label">Sugerido</span>
              <span class="ws-inline-value tabular-nums">
                {{ s.suggestedWeight }} kg × {{ s.suggestedReps }}
              </span>
              <span class="ws-inline-delta tabular-nums" [class]="'delta-' + s.progressionType">
                @if (s.progressionType === 'increase_weight') { +{{ s.deltaFromLastWeek }} kg }
                @else if (s.progressionType === 'increase_reps') { +1 rep }
                @else if (s.progressionType === 'deload') { {{ s.deltaFromLastWeek }} kg }
                @else { Mantener }
              </span>
            </div>
          </div>

          <div class="ws-inline-actions">
            <button
              type="button"
              class="ws-inline-apply"
              (click)="useSuggestion.emit(s)"
              [attr.aria-label]="'Aplicar sugerencia de ' + s.suggestedWeight + ' kg por ' + s.suggestedReps + ' repeticiones'"
            >
              <fc-icon name="check" [size]="16" aria-hidden="true"></fc-icon>
              <span>Aplicar</span>
            </button>

            <button
              type="button"
              class="ws-inline-toggle"
              (click)="showDetails.set(!showDetails())"
              [attr.aria-expanded]="showDetails()"
              aria-label="Ver detalles del cálculo de sugerencia"
            >
              <fc-icon [name]="showDetails() ? 'chevron-up' : 'chevron-down'" [size]="16" aria-hidden="true"></fc-icon>
            </button>
          </div>

          @if (showDetails()) {
            <div class="ws-inline-details">
              <p class="ws-inline-reason">{{ s.reasoning }}</p>
              <div class="ws-inline-meta tabular-nums">
                <span class="ws-meta-chip">1RM est.: <strong>{{ s.oneRM }} kg</strong></span>
                <span class="ws-meta-chip">Intensidad: <strong>{{ s.prPercent }}% PR</strong></span>
                <span class="ws-meta-chip">
                  @if (s.confidence === 'high') { Confianza alta }
                  @else if (s.confidence === 'medium') { Confianza media }
                  @else { Poca data }
                </span>
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="ws-card" [class]="'ws-' + s.progressionType">
          <!-- Header -->
          <div class="ws-header">
            <div class="ws-bulb" aria-hidden="true">
              <fc-icon name="zap" [size]="20" aria-hidden="true"></fc-icon>
            </div>
            <div class="ws-header-text">
              <h3>Sugerencia para hoy</h3>
              <span class="ws-confidence" [class]="'conf-' + s.confidence">
                @if (s.confidence === 'high') { Alta confianza }
                @if (s.confidence === 'medium') { Media confianza }
                @if (s.confidence === 'low') { Poca data }
              </span>
            </div>
          </div>

          <!-- Sugerencia principal -->
          <div class="ws-main">
            <div class="ws-last-week">
              <span class="ws-label">Semana pasada</span>
              <span class="ws-value tabular-nums">{{ s.lastWeekBest?.weight }}kg × {{ s.lastWeekBest?.reps }}</span>
            </div>

            <div class="ws-arrow tabular-nums" [class]="'arrow-' + s.progressionType">
              @if (s.progressionType === 'increase_weight') { +{{ s.deltaFromLastWeek }}kg }
              @if (s.progressionType === 'increase_reps') { +1 rep }
              @if (s.progressionType === 'maintain') { Igual }
              @if (s.progressionType === 'deload') { {{ s.deltaFromLastWeek }}kg }
            </div>

            <div class="ws-suggested">
              <span class="ws-label">Sugerido</span>
              <span class="ws-suggested-weight tabular-nums">{{ s.suggestedWeight }}kg</span>
              <span class="ws-suggested-reps tabular-nums">× {{ s.suggestedReps }}</span>
            </div>
          </div>

          <!-- Razón -->
          <p class="ws-reasoning">{{ s.reasoning }}</p>

          <!-- Métricas -->
          <div class="ws-metrics">
            <div class="ws-metric">
              <span class="ws-metric-label">1RM Est.</span>
              <span class="ws-metric-value tabular-nums">{{ s.oneRM }}kg</span>
              <span class="ws-metric-formula">{{ s.oneRMFormula }}</span>
            </div>
            <div class="ws-metric">
              <span class="ws-metric-label">% del PR</span>
              <span class="ws-metric-value tabular-nums" [class.pr-high]="s.prPercent >= 95">
                {{ s.prPercent }}%
              </span>
              <div class="ws-pr-bar" aria-hidden="true">
                <div class="ws-pr-fill" [style.width.%]="s.prPercent"></div>
              </div>
            </div>
            @if (s.personalRecord) {
              <div class="ws-metric">
                <span class="ws-metric-label">PR Actual</span>
                <span class="ws-metric-value pr tabular-nums">{{ s.personalRecord.weight }}kg</span>
              </div>
            }
          </div>

          <!-- Botones -->
          <div class="ws-actions">
            <button type="button" class="ws-btn-primary" (click)="useSuggestion.emit(s)">
              Usar sugerencia
            </button>
            <button type="button" class="ws-btn-secondary" (click)="customize.emit()">
              Personalizar
            </button>
          </div>
        </div>
      }
    }
  `,
  styleUrl: './weight-suggestion.component.scss'
})
export class WeightSuggestionComponent {
  suggestion = input<WeightSuggestion | null>(null);
  compact = input<boolean>(false);
  useSuggestion = output<WeightSuggestion>();
  customize = output<void>();

  showDetails = signal(false);
}
