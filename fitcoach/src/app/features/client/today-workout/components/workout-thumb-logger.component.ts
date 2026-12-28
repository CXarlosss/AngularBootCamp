import { Component, ChangeDetectionStrategy, input, output, signal, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SetLog } from '../../../../core/models/workout-log.model';
import { HapticService } from '../../../../core/services/haptic.service';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-workout-thumb-logger',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, FcIconComponent],
  template: `
    <div class="thumb-logger-container">
      <!-- Cabecera de la serie activa -->
      <div class="logger-header">
        <div class="set-indicator">
          @if (isWarmup()) {
            <span class="set-pill warmup-pill">Calentamiento</span>
            <span class="set-target">no cuenta como efectiva</span>
          } @else {
            <span class="set-pill">Serie {{ setNumber() }}</span>
            <span class="set-target">de {{ totalSets() }}</span>
          }
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="warmup-toggle-btn"
            [class.active]="isWarmup()"
            [attr.aria-pressed]="isWarmup() ? 'true' : 'false'"
            (click)="toggleWarmup()"
            aria-label="Marcar esta serie como calentamiento"
          >
            <fc-icon name="flame" [size]="13" aria-hidden="true"></fc-icon>
            <span>Calentamiento</span>
          </button>

          @if (previousSet(); as prev) {
            <button
              type="button"
              class="prefill-btn"
              (click)="prefillFromPrevious()"
              aria-label="Última vez: {{ prev.weightKg }}kg × {{ prev.repsDone }}, cargar valores de serie anterior"
            >
              <fc-icon name="rotate-ccw" [size]="13" aria-hidden="true"></fc-icon>
              <span>Última vez: {{ prev.weightKg }}kg × {{ prev.repsDone }}</span>
            </button>
          }
        </div>
      </div>

      <!-- Zona de Controles principales en la zona del pulgar -->
      <div class="steppers-grid">
        <!-- Control de Peso -->
        <div class="control-card">
          <div class="control-label-row">
            <label [for]="'weight-input-' + setNumber()" class="control-label">Peso (kg)</label>
          </div>

          <div class="main-input-wrap">
            <button
              type="button"
              class="stepper-action-btn"
              (click)="adjustWeight(-1)"
              aria-label="Disminuir peso 1 kg"
            >
              <fc-icon name="minus" [size]="18" aria-hidden="true"></fc-icon>
            </button>

            <input
              [id]="'weight-input-' + setNumber()"
              type="number"
              step="0.5"
              min="0"
              inputmode="decimal"
              autocomplete="off"
              class="logger-input tabular-nums"
              [ngModel]="weight()"
              (ngModelChange)="onWeightChange(+$event)"
            />

            <button
              type="button"
              class="stepper-action-btn"
              (click)="adjustWeight(1)"
              aria-label="Aumentar peso 1 kg"
            >
              <fc-icon name="plus" [size]="18" aria-hidden="true"></fc-icon>
            </button>
          </div>

          <div class="quick-chips" role="group" aria-label="Ajuste rápido de peso">
            <button type="button" class="chip-btn tabular-nums" (click)="adjustWeight(1)" aria-label="Sumar 1 kg">+1</button>
            <button type="button" class="chip-btn highlight tabular-nums" (click)="adjustWeight(2.5)" aria-label="Sumar 2.5 kg">+2.5</button>
            <button type="button" class="chip-btn tabular-nums" (click)="adjustWeight(5)" aria-label="Sumar 5 kg">+5</button>
          </div>
        </div>

        <!-- Control de Repeticiones -->
        <div class="control-card">
          <div class="control-label-row">
            <label [for]="'reps-input-' + setNumber()" class="control-label">Repeticiones</label>
          </div>

          <div class="main-input-wrap">
            <button
              type="button"
              class="stepper-action-btn"
              (click)="adjustReps(-1)"
              aria-label="Disminuir 1 repetición"
            >
              <fc-icon name="minus" [size]="18" aria-hidden="true"></fc-icon>
            </button>

            <input
              [id]="'reps-input-' + setNumber()"
              type="number"
              min="1"
              max="100"
              inputmode="numeric"
              autocomplete="off"
              class="logger-input tabular-nums"
              [ngModel]="reps()"
              (ngModelChange)="onRepsChange(+$event)"
            />

            <button
              type="button"
              class="stepper-action-btn"
              (click)="adjustReps(1)"
              aria-label="Aumentar 1 repetición"
            >
              <fc-icon name="plus" [size]="18" aria-hidden="true"></fc-icon>
            </button>
          </div>

          <div class="quick-chips" role="group" aria-label="Ajuste rápido de repeticiones">
            <button type="button" class="chip-btn tabular-nums" (click)="adjustReps(-1)" aria-label="Restar 1 repetición">-1</button>
            <button type="button" class="chip-btn highlight tabular-nums" (click)="adjustReps(1)" aria-label="Sumar 1 repetición">+1</button>
            <button type="button" class="chip-btn tabular-nums" (click)="adjustReps(2)" aria-label="Sumar 2 repeticiones">+2</button>
          </div>
        </div>
      </div>

      <!-- Selector rápido opcional de RPE / RIR (cero fricción, solo series efectivas) -->
      @if (!isWarmup()) {
        <div class="effort-row">
          <div class="effort-header">
            <div class="effort-mode-switch" role="group" aria-label="Tipo de esfuerzo opcional">
              <button
                type="button"
                class="effort-mode-btn"
                [class.active]="effortMode() === 'rpe'"
                (click)="setEffortMode('rpe')"
              >
                RPE
              </button>
              <button
                type="button"
                class="effort-mode-btn"
                [class.active]="effortMode() === 'rir'"
                (click)="setEffortMode('rir')"
              >
                RIR
              </button>
            </div>
            <span class="effort-hint">
              @if (effortMode() === 'rpe' && targetRpe() != null) {
                Obj. RPE {{ targetRpe() }}
              } @else if (effortMode() === 'rir' && targetRir() != null) {
                Obj. RIR {{ targetRir() }}
              } @else {
                Opcional
              }
            </span>
          </div>

          <div class="effort-chips" role="group" [attr.aria-label]="effortMode() === 'rpe' ? 'Seleccionar RPE opcional' : 'Seleccionar RIR opcional'">
            @if (effortMode() === 'rpe') {
              @for (val of rpeOptions; track val) {
                <button
                  type="button"
                  class="effort-chip tabular-nums"
                  [class.selected]="selectedRpe() === val"
                  [attr.aria-pressed]="selectedRpe() === val ? 'true' : 'false'"
                  (click)="toggleRpe(val)"
                >
                  {{ val }}
                </button>
              }
            } @else {
              @for (val of rirOptions; track val) {
                <button
                  type="button"
                  class="effort-chip tabular-nums"
                  [class.selected]="selectedRir() === val"
                  [attr.aria-pressed]="selectedRir() === val ? 'true' : 'false'"
                  (click)="toggleRir(val)"
                >
                  {{ val }}
                </button>
              }
            }
          </div>
        </div>
      }

      <!-- Notas opcionales colapsables -->
      @if (showNotes()) {
        <div class="notes-wrap">
          <label [for]="'set-notes-' + setNumber()" class="sr-only">Notas de la serie</label>
          <textarea
            [id]="'set-notes-' + setNumber()"
            class="notes-textarea"
            rows="2"
            placeholder="¿Algún dolor, sensación o ajuste en esta serie?"
            [ngModel]="notes()"
            (ngModelChange)="notes.set($event)"
          ></textarea>
        </div>
      }

      <!-- Barra de acciones: Toggle Notas + Botón HECHO en thumb-zone -->
      <div class="action-footer">
        <button
          type="button"
          class="notes-toggle-btn"
          (click)="showNotes.set(!showNotes())"
          [class.active]="showNotes() || notes().trim().length > 0"
          [attr.aria-pressed]="showNotes() ? 'true' : 'false'"
          aria-label="Añadir nota a esta serie"
        >
          <fc-icon name="edit" [size]="16" aria-hidden="true"></fc-icon>
          <span>{{ showNotes() ? 'Ocultar nota' : 'Añadir nota' }}</span>
        </button>

        <button
          type="button"
          class="btn-hecho"
          [disabled]="(!isWarmup() && weight() <= 0) || reps() <= 0"
          (click)="logSet()"
          [attr.aria-label]="isWarmup() ? 'Registrar serie de calentamiento' : 'Hecho, registrar serie completada'"
        >
          <fc-icon [name]="isWarmup() ? 'flame' : 'check'" [size]="20" aria-hidden="true"></fc-icon>
          <span>{{ isWarmup() ? 'Registrar calentamiento' : 'Hecho' }}</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      container-type: inline-size;
    }

    .thumb-logger-container {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      box-shadow: var(--shadow-sm);
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
    }

    .logger-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .set-indicator {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .set-pill {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--badge-accent-text);
      background: var(--badge-accent-bg);
      border: 1px solid var(--border);
      padding: var(--space-1) var(--space-2-5);
      border-radius: var(--radius-full);
    }

    .set-pill.warmup-pill {
      background: rgba(245, 158, 11, 0.16);
      border-color: rgba(245, 158, 11, 0.5);
      color: #f59e0b;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--space-1-5);
      flex-wrap: wrap;
      max-width: 100%;
    }

    .warmup-toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-height: 38px;
      padding: 6px 11px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
    }

    .warmup-toggle-btn.active {
      background: rgba(245, 158, 11, 0.16);
      border-color: rgba(245, 158, 11, 0.6);
      color: #f59e0b;
    }

    .warmup-toggle-btn:focus-visible,
    .effort-mode-btn:focus-visible,
    .effort-chip:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .effort-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: var(--space-2-5) var(--space-3);
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
    }

    .effort-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .effort-mode-switch {
      display: inline-flex;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      padding: 2px;
      gap: 2px;
    }

    .effort-mode-btn {
      min-height: 28px;
      padding: 0 10px;
      border-radius: var(--radius-full);
      border: none;
      background: transparent;
      color: var(--text-subtle);
      font-family: inherit;
      font-size: 11px;
      font-weight: var(--font-weight-bold);
      cursor: pointer;
    }

    .effort-mode-btn.active {
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
    }

    .effort-hint {
      font-size: 11px;
      font-weight: var(--font-weight-semibold);
      color: var(--text-subtle);
    }

    .effort-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .effort-chip {
      flex: 1 1 42px;
      min-height: 36px;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
    }

    .effort-chip.selected {
      background: var(--badge-accent-bg);
      border-color: var(--accent-text);
      color: var(--badge-accent-text);
    }

    .set-target {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-subtle);
    }

    .prefill-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1-5);
      min-height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      padding: var(--space-2) var(--space-3);
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
      max-width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    .prefill-btn span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    @media (hover: hover) {
      .prefill-btn:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
    }

    .prefill-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    /* Steppers Grid (Adaptativo por contenedor) */
    .steppers-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-3);
      width: 100%;
      box-sizing: border-box;
    }

    @container (min-width: 520px) {
      .steppers-grid {
        grid-template-columns: 1fr 1fr;
      }
    }

    .control-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-2-5);
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
    }

    .control-label-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .control-label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text-muted);
    }

    .quick-chips {
      display: grid;
      grid-template-columns: repeat(3, minmax(var(--touch-target-min, 44px), 1fr));
      gap: var(--touch-target-gap, 8px);
      width: 100%;
      box-sizing: border-box;
    }

    .chip-btn {
      min-height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      padding: var(--space-2) var(--space-1-5);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      font-family: inherit;
      border-radius: var(--radius-sm);
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
    }

    .chip-btn.highlight {
      background: var(--badge-accent-bg);
      border-color: var(--accent-text);
      color: var(--badge-accent-text);
    }

    @media (hover: hover) {
      .chip-btn:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
      .chip-btn.highlight:hover {
        filter: brightness(1.06);
      }
    }

    .chip-btn:active {
      transform: scale(0.95);
    }

    .chip-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .main-input-wrap {
      display: flex;
      align-items: center;
      gap: var(--touch-target-gap, 8px);
      width: 100%;
      box-sizing: border-box;
    }

    .stepper-action-btn {
      min-width: var(--touch-target-min, 44px);
      width: var(--input-min-height, 48px);
      min-height: var(--input-min-height, 48px);
      height: var(--input-min-height, 48px);
      border-radius: var(--radius-md);
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
      flex-shrink: 0;
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .stepper-action-btn:hover {
        background: var(--surface-hover);
      }
    }

    .stepper-action-btn:active {
      transform: scale(0.94);
    }

    .stepper-action-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .logger-input {
      flex: 1;
      min-height: var(--input-min-height, 48px);
      height: var(--input-min-height, 48px);
      min-width: 0;
      width: 100%;
      text-align: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      color: var(--text);
      font-family: inherit;
      font-size: clamp(1.125rem, 4vw, 1.375rem);
      font-weight: var(--font-weight-extrabold);
      box-sizing: border-box;
      scroll-margin-top: var(--space-8);
      scroll-margin-bottom: var(--space-16);
    }

    .logger-input:focus {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
      border-color: var(--border-focus);
      box-shadow: var(--focus-ring-shadow);
    }

    .notes-wrap {
      animation: noteFadeIn var(--duration-fast) var(--ease-out);
    }

    @keyframes noteFadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .notes-textarea {
      width: 100%;
      min-height: var(--input-min-height, 48px);
      box-sizing: border-box;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      color: var(--text);
      font-family: inherit;
      font-size: var(--input-font-size, 1rem);
      padding: var(--space-2-5) var(--space-3);
      resize: vertical;
      scroll-margin-top: var(--space-8);
      scroll-margin-bottom: var(--space-16);
    }

    .notes-textarea::placeholder {
      color: var(--text-subtle);
    }

    .notes-textarea:focus {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
      border-color: var(--border-focus);
    }

    /* Footer con Botón Hecho grande accesible con el pulgar */
    .action-footer {
      display: flex;
      align-items: center;
      gap: var(--space-2-5);
      width: 100%;
      box-sizing: border-box;
    }

    .notes-toggle-btn {
      min-height: var(--input-min-height, 48px);
      min-width: var(--touch-target-min, 44px);
      padding: 0 var(--space-3);
      border-radius: var(--radius-md);
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1-5);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
      flex-shrink: 0;
      white-space: nowrap;
      box-sizing: border-box;
    }

    .notes-toggle-btn.active {
      background: var(--badge-accent-bg);
      border-color: var(--accent-text);
      color: var(--badge-accent-text);
    }

    @media (hover: hover) {
      .notes-toggle-btn:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
    }

    .btn-hecho {
      flex: 1;
      min-height: var(--input-min-height, 48px);
      min-width: var(--touch-target-min, 44px);
      border-radius: var(--radius-md);
      background: var(--accent);
      border: none;
      color: var(--accent-contrast);
      font-family: inherit;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-extrabold);
      letter-spacing: 0.02em;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      cursor: pointer;
      box-shadow: var(--shadow-md);
      transition: background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .btn-hecho:hover:not(:disabled) {
        background: var(--accent-hover);
        transform: translateY(-1px);
      }
    }

    .btn-hecho:active:not(:disabled) {
      transform: scale(0.97);
      background: var(--accent-active);
    }

    .btn-hecho:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      box-shadow: none;
    }

    .btn-hecho:focus-visible,
    .notes-toggle-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    @container (max-width: 340px) {
      .thumb-logger-container {
        padding: var(--space-3);
        gap: var(--space-2-5);
      }
      .stepper-action-btn {
        width: var(--touch-target-min, 44px);
      }
      .notes-toggle-btn span {
        display: none;
      }
      .notes-toggle-btn {
        width: var(--input-min-height, 48px);
        padding: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .notes-wrap,
      .chip-btn,
      .stepper-action-btn,
      .btn-hecho,
      .notes-toggle-btn,
      .prefill-btn {
        animation: none !important;
        transition: none !important;
      }
    }
  `]
})
export class WorkoutThumbLoggerComponent {
  setNumber   = input.required<number>();
  totalSets   = input.required<number>();
  exerciseId  = input.required<string>();
  exerciseName = input.required<string>();
  previousSet = input<SetLog | null>(null);
  targetWeight = input<number | null>(null);
  targetReps   = input<number | null>(null);
  targetRpe    = input<number | null>(null);
  targetRir    = input<number | null>(null);

  setLogged = output<Omit<SetLog, 'id'>>();

  private haptic = inject(HapticService);

  readonly rpeOptions = [7, 8, 8.5, 9, 9.5, 10] as const;
  readonly rirOptions = [3, 2, 1, 0] as const;

  weight = signal(0);
  reps   = signal(10);
  notes  = signal('');
  showNotes = signal(false);
  isWarmup = signal(false);
  effortMode = signal<'rpe' | 'rir'>('rpe');
  selectedRpe = signal<number | null>(null);
  selectedRir = signal<number | null>(null);

  constructor() {
    effect(() => {
      const prev = this.previousSet();
      if (prev) {
        this.weight.set(prev.weightKg);
        this.reps.set(prev.repsDone);
      } else {
        if (this.targetWeight()) {
          this.weight.set(this.targetWeight()!);
        }
        if (this.targetReps()) {
          this.reps.set(this.targetReps()!);
        }
      }
    });

    effect(() => {
      if (this.targetRir() != null && this.targetRpe() == null) {
        this.effortMode.set('rir');
      } else if (this.targetRpe() != null) {
        this.effortMode.set('rpe');
      }
    });
  }

  toggleWarmup(): void {
    this.haptic.trigger('light');
    this.isWarmup.update(v => !v);
    if (this.isWarmup()) {
      this.selectedRpe.set(null);
      this.selectedRir.set(null);
    }
  }

  setEffortMode(mode: 'rpe' | 'rir'): void {
    this.effortMode.set(mode);
    if (mode === 'rpe') {
      this.selectedRir.set(null);
    } else {
      this.selectedRpe.set(null);
    }
  }

  toggleRpe(val: number): void {
    this.haptic.trigger('light');
    this.selectedRir.set(null);
    this.selectedRpe.update(cur => (cur === val ? null : val));
  }

  toggleRir(val: number): void {
    this.haptic.trigger('light');
    this.selectedRpe.set(null);
    this.selectedRir.update(cur => (cur === val ? null : val));
  }

  prefillFromPrevious(): void {
    const prev = this.previousSet();
    if (prev) {
      this.weight.set(prev.weightKg);
      this.reps.set(prev.repsDone);
      this.haptic.trigger('light');
    }
  }

  adjustWeight(delta: number): void {
    this.haptic.trigger('light');
    this.weight.update(w => Math.max(0, Math.round((w + delta) * 10) / 10));
  }

  adjustReps(delta: number): void {
    this.haptic.trigger('light');
    this.reps.update(r => Math.max(1, r + delta));
  }

  applyValues(weight: number, reps: number): void {
    this.weight.set(weight);
    this.reps.set(reps);
  }

  onWeightChange(val: number): void {
    this.weight.set(Math.max(0, val));
  }

  onRepsChange(val: number): void {
    this.reps.set(Math.max(1, val));
  }

  logSet(): void {
    const warmup = this.isWarmup();
    this.haptic.trigger(warmup ? 'light' : 'medium');
    this.setLogged.emit({
      exerciseId:   this.exerciseId(),
      exerciseName: this.exerciseName(),
      setNumber:    warmup ? 0 : this.setNumber(),
      weightKg:     this.weight(),
      repsDone:     this.reps(),
      completedAt:  new Date(),
      isWarmup:     warmup,
      actualRpe:    warmup ? null : this.selectedRpe(),
      actualRir:    warmup ? null : this.selectedRir(),
      notes:        this.notes().trim() || undefined,
    });
    this.isWarmup.set(false);
    this.selectedRpe.set(null);
    this.selectedRir.set(null);
    this.notes.set('');
    this.showNotes.set(false);
  }
}

