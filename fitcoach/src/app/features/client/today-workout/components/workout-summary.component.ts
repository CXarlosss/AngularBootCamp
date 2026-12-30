import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CompletedWorkoutSummary } from '../../../../state/workout.store';
import { ComputedRankState } from '../../../../core/progression/progression.models';
import { computeRankState } from '../../../../core/progression/progression.catalog';
import { HexEmblemComponent } from '../../../../shared/components/hex-emblem/hex-emblem.component';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-workout-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, HexEmblemComponent, FcIconComponent],
  template: `
    @if (summarySig(); as sum) {
    <section class="summary-screen" aria-labelledby="workout-summary-title">
      <!-- Cabecera de logro -->
      <div class="summary-hero fc-card">
        <div class="hero-emblem-wrap">
          <fc-hex-emblem
            [rankId]="rankStateSig().rankId"
            [divisionLabel]="rankStateSig().divLabel"
            size="md"
          />
        </div>

        <span class="hero-eyebrow font-display">Sesión guardada</span>
        <h2 id="workout-summary-title" class="hero-title font-display">
          ¡Entrenamiento completado!
        </h2>
        <p class="hero-subtitle">{{ sum.dayLabel }}</p>
      </div>

      <!-- Métricas principales de la sesión (Outfit tabular-nums) -->
      <div class="metrics-grid" role="group" aria-label="Resumen numérico de la sesión">
        <div class="metric-card fc-card">
          <span class="metric-val tabular-nums">{{ sum.workingSetsCount }}</span>
          <span class="metric-lbl">Series</span>
          @if (sum.warmupSetsCount > 0) {
            <span class="metric-sub tabular-nums">+{{ sum.warmupSetsCount }} cal.</span>
          }
        </div>

        <div class="metric-card fc-card">
          <span class="metric-val tabular-nums">{{ sum.totalVolumeKg | number:'1.0-0' }}</span>
          <span class="metric-lbl">Kilos</span>
          <span class="metric-sub">Volumen total</span>
        </div>

        <div class="metric-card fc-card" [class.has-pr]="sum.records.length > 0">
          <span class="metric-val tabular-nums">{{ sum.records.length }}</span>
          <span class="metric-lbl">Récords</span>
          <span class="metric-sub">
            {{ sum.records.length === 1 ? 'Nuevo PR' : (sum.records.length > 1 ? 'Nuevos PRs' : 'Sin nuevo PR') }}
          </span>
        </div>
      </div>

      <!-- Detalle de récords batidos -->
      @if (sum.records.length > 0) {
        <div class="records-card fc-card" aria-label="Récords personales batidos">
          <div class="card-head">
            <fc-icon name="award" [size]="16" aria-hidden="true"></fc-icon>
            <h3 class="card-title font-display">Récords de hoy</h3>
          </div>

          <ul class="records-list">
            @for (rec of sum.records; track rec.exerciseName) {
              <li class="record-row">
                <span class="record-name">{{ rec.exerciseName }}</span>
                <span class="record-badge tabular-nums">
                  {{ rec.weightKg }} kg (+{{ rec.deltaKg }} kg)
                </span>
              </li>
            }
          </ul>
        </div>
      }

      <!-- XP ganada y progreso a la siguiente división -->
      <div class="xp-card fc-card" aria-label="Experiencia y progreso de división">
        <div class="xp-row">
          <div class="xp-meta">
            <span class="xp-kicker">XP ganada</span>
            @if (sum.xpStatus === 'confirmed' && sum.awardedXp !== null) {
              <span class="xp-amount confirmed tabular-nums">+{{ sum.awardedXp | number }} XP</span>
            } @else if (sum.xpStatus === 'syncing') {
              <span class="xp-amount syncing">Calculando en servidor…</span>
            } @else {
              <span class="xp-amount pending">Pendiente</span>
            }
          </div>

          @if (sum.xpStatus === 'pending') {
            <span class="xp-status-pill pending" role="status">
              <fc-icon name="clock" [size]="13" aria-hidden="true"></fc-icon>
              <span>{{ isOnlineSig() ? 'En cola' : 'Sin conexión' }}</span>
            </span>
          } @else if (sum.xpStatus === 'confirmed') {
            <span class="xp-status-pill confirmed">
              <fc-icon name="check" [size]="13" aria-hidden="true"></fc-icon>
              <span>Confirmada</span>
            </span>
          }
        </div>

        @if (sum.xpStatus === 'pending') {
          <p class="xp-pending-note">
            @if (isOnlineSig()) {
              Tu entreno está guardado y esperando confirmación del servidor para calcular la XP.
            } @else {
              Tu entreno está guardado en el móvil. La XP se calculará en el servidor en cuanto recuperes la conexión.
            }
          </p>
        }

        <div class="division-block">
          <div class="div-header">
            <span class="div-rank font-display">{{ currentRankLabel() }}</span>
            <span class="div-next tabular-nums">
              @if (rankStateSig().nextLabel) {
                Faltan {{ rankStateSig().xpToNext | number }} XP para {{ rankStateSig().nextLabel }}
              } @else {
                Rango máximo alcanzado
              }
            </span>
          </div>

          <div class="div-bar-track" aria-hidden="true">
            <div class="div-bar-fill xp-bar-fill" [style.width.%]="rankStateSig().pct"></div>
          </div>

          <div class="div-foot">
            <span class="tabular-nums">{{ rankStateSig().pct }}% en división actual</span>
            @if (sum.xpStatus === 'pending') {
              <span>Antes de sincronizar esta sesión</span>
            }
          </div>
        </div>
      </div>

      <!-- Acciones finales -->
      <div class="summary-actions">
        <button type="button" class="btn-summary-primary font-display" (click)="viewProgress.emit()">
          Ver mi progreso
        </button>
        <button type="button" class="btn-summary-secondary font-display" (click)="goHome.emit()">
          Volver al inicio
        </button>
      </div>
    </section>
    }
  `,
  styles: [`
    .summary-screen {
      display: flex;
      flex-direction: column;
      gap: var(--space-3, 12px);
      padding: var(--space-3-5, 14px) var(--space-4, 16px) calc(var(--nav-height-mobile, 72px) + 28px);
      max-width: 560px;
      margin: 0 auto;
      width: 100%;
      box-sizing: border-box;
    }

    .fc-card {
      background: var(--surface, #18181B);
      border: 1px solid var(--border, #334155);
      border-radius: var(--radius-lg, 18px);
      padding: var(--space-4, 16px);
      box-shadow: var(--shadow-sm);
    }

    .summary-hero {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: var(--space-4, 16px);
    }

    .hero-emblem-wrap {
      margin-bottom: 4px;
    }

    .hero-eyebrow {
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--accent-text, #10B981);
    }

    .hero-title {
      margin: 0;
      font-size: 1.4rem;
      font-weight: 700;
      line-height: 1.15;
      color: var(--text, #F8FAFC);
    }

    .hero-subtitle {
      margin: 0;
      font-size: 0.86rem;
      color: var(--text-muted, #CBD5E1);
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-2-5, 10px);
    }

    .metric-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 2px;
      padding: 14px 8px;
      min-width: 0;
    }

    .metric-card.has-pr {
      border-color: var(--accent-text, #10B981);
    }

    .metric-val {
      font-family: var(--font-sans) !important;
      font-size: 1.35rem;
      font-weight: 800;
      color: var(--text, #F8FAFC);
      line-height: 1.15;
    }

    .metric-lbl {
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted, #CBD5E1);
    }

    .metric-sub {
      font-family: var(--font-sans);
      font-size: 0.7rem;
      color: var(--text-subtle, #94A3B8);
    }

    .records-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .card-head {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--accent-text, #10B981);
    }

    .card-title {
      margin: 0;
      font-size: 0.86rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text, #F8FAFC);
    }

    .records-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .record-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: var(--radius-md, 12px);
      background: var(--bg, #09090B);
      border: 1px solid var(--border-subtle, #334155);
    }

    .record-name {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--text);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .record-badge {
      font-family: var(--font-sans) !important;
      flex-shrink: 0;
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--accent-text, #10B981);
    }

    .xp-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .xp-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }

    .xp-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .xp-kicker {
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-subtle, #94A3B8);
    }

    .xp-amount {
      font-family: var(--font-sans) !important;
      font-size: 1.25rem;
      font-weight: 800;
      line-height: 1.2;
    }

    .xp-amount.confirmed { color: var(--accent-text, #10B981); }
    .xp-amount.syncing   { color: var(--cyan-text, #22D3EE); font-size: 0.96rem; }
    .xp-amount.pending   { color: var(--badge-warning-text, #FBBF24); }

    .xp-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: var(--radius-full, 9999px);
      font-size: 0.74rem;
      font-weight: 700;
    }

    .xp-status-pill.pending {
      background: var(--badge-warning-bg);
      color: var(--badge-warning-text);
      border: 1px solid var(--border-subtle);
    }

    .xp-status-pill.confirmed {
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      border: 1px solid var(--border-subtle);
    }

    .xp-pending-note {
      margin: 0;
      font-size: 0.8rem;
      line-height: 1.45;
      color: var(--text-muted, #CBD5E1);
    }

    .division-block {
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding-top: 10px;
      border-top: 1px solid var(--border-subtle, #334155);
    }

    .div-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .div-rank {
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--text);
    }

    .div-next {
      font-family: var(--font-sans) !important;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--cyan-text, #22D3EE);
    }

    .div-bar-track {
      height: 10px;
      background: var(--bg, #09090B);
      border: 1px solid var(--border, #334155);
      border-radius: var(--radius-full, 9999px);
      overflow: hidden;
    }

    .div-bar-fill {
      height: 100%;
      background: var(--progress-gradient, linear-gradient(90deg, #10B981, #22D3EE));
      border-radius: inherit;
    }

    .div-foot {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 0.74rem;
      color: var(--text-subtle, #94A3B8);
    }

    .summary-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 4px;
    }

    .btn-summary-primary,
    .btn-summary-secondary {
      width: 100%;
      min-height: 48px;
      border-radius: var(--radius-md, 14px);
      font-size: 0.92rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      cursor: pointer;
    }

    .btn-summary-primary {
      border: none;
      background: var(--accent, #10B981);
      color: var(--accent-contrast, #09090B);
      box-shadow: var(--shadow-sm);
    }

    .btn-summary-secondary {
      border: 1px solid var(--border, #334155);
      background: var(--surface, #18181B);
      color: var(--text, #F8FAFC);
    }

    .btn-summary-primary:focus-visible,
    .btn-summary-secondary:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #22D3EE);
      outline-offset: 2px;
    }
  `],
})
export class WorkoutSummaryComponent {
  readonly summarySig = signal<CompletedWorkoutSummary | null>(null);
  readonly rankStateSig = signal<ComputedRankState>(computeRankState(0));
  readonly isOnlineSig = signal<boolean>(true);

  @Input({ required: true }) set summary(value: CompletedWorkoutSummary) {
    this.summarySig.set(value);
  }

  @Input({ required: true }) set rankState(value: ComputedRankState) {
    this.rankStateSig.set(value);
  }

  @Input() set isOnline(value: boolean) {
    this.isOnlineSig.set(Boolean(value));
  }

  @Output() readonly viewProgress = new EventEmitter<void>();
  @Output() readonly goHome = new EventEmitter<void>();

  readonly currentRankLabel = computed(() => {
    const r = this.rankStateSig();
    return r.hasDivisions && r.divLabel ? `${r.rankName} ${r.divLabel}` : r.rankName;
  });
}
