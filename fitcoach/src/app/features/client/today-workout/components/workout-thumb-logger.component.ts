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
          <span class="set-pill">Serie {{ setNumber() }}</span>
          <span class="set-target">de {{ totalSets() }}</span>
        </div>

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

      <!-- Zona de Controles principales en la zona del pulgar -->
      <div class="steppers-grid">
        <!-- Control de Peso -->
        <div class="control-card">
          <div class="control-label-row">
            <label [for]="'weight-input-' + setNumber()" class="control-label">Peso (kg)</label>
            <div class="quick-chips">
              <button type="button" class="chip-btn" (click)="adjustWeight(1)">+1</button>
              <button type="button" class="chip-btn highlight" (click)="adjustWeight(2.5)">+2.5</button>
              <button type="button" class="chip-btn" (click)="adjustWeight(5)">+5</button>
            </div>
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
        </div>

        <!-- Control de Repeticiones -->
        <div class="control-card">
          <div class="control-label-row">
            <label [for]="'reps-input-' + setNumber()" class="control-label">Repeticiones</label>
            <div class="quick-chips">
              <button type="button" class="chip-btn" (click)="adjustReps(-1)">-1</button>
              <button type="button" class="chip-btn highlight" (click)="adjustReps(1)">+1</button>
              <button type="button" class="chip-btn" (click)="adjustReps(2)">+2</button>
            </div>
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
        </div>
      </div>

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
          aria-label="Añadir nota a esta serie"
        >
          <fc-icon name="edit" [size]="16" aria-hidden="true"></fc-icon>
          <span>{{ showNotes() ? 'Ocultar nota' : 'Añadir nota' }}</span>
        </button>

        <button
          type="button"
          class="btn-hecho"
          [disabled]="weight() <= 0 || reps() <= 0"
          (click)="logSet()"
          aria-label="Hecho, registrar serie completada"
        >
          <fc-icon name="check" [size]="20" aria-hidden="true"></fc-icon>
          <span>Hecho</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .thumb-logger-container {
      background: var(--surface);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      border-radius: var(--radius-lg, 16px);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-shadow: var(--shadow-sm);
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
    }

    .logger-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .set-indicator {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .set-pill {
      font-size: 13px;
      font-weight: 700;
      color: var(--text);
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 3px 10px;
      border-radius: var(--radius-full);
    }

    .set-target {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-subtle);
    }

    .prefill-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: var(--surface-2);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      border-radius: var(--radius-full);
      color: var(--text-muted);
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
      max-width: 100%;
      min-width: 0;
    }

    .prefill-btn span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .prefill-btn:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text);
    }

    .prefill-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    /* Steppers Grid */
    .steppers-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      width: 100%;
      box-sizing: border-box;
    }

    @media (max-width: 580px) {
      .steppers-grid {
        grid-template-columns: 1fr;
        gap: 10px;
      }
    }

    .control-card {
      background: var(--surface-2);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.06));
      border-radius: var(--radius-md, 12px);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
    }

    .control-label-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }

    .control-label {
      font-size: 13px;
      font-weight: 700;
      color: var(--text-muted);
      white-space: nowrap;
    }

    .quick-chips {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }

    .chip-btn {
      height: 24px;
      padding: 0 6px;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 700;
      font-family: inherit;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.06);
      color: var(--text-muted);
      cursor: pointer;
      transition: background 0.1s;
    }

    .chip-btn.highlight {
      background: var(--accent-subtle, rgba(16, 185, 129, 0.12));
      border-color: rgba(16, 185, 129, 0.35);
      color: var(--accent-text);
    }

    .chip-btn:hover {
      background: rgba(255, 255, 255, 0.12);
      color: var(--text);
    }

    .main-input-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      box-sizing: border-box;
    }

    .stepper-action-btn {
      width: 46px;
      height: 48px;
      border-radius: var(--radius-md, 12px);
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s, transform 0.1s;
      flex-shrink: 0;
    }

    .stepper-action-btn:active {
      transform: scale(0.94);
    }

    .stepper-action-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .logger-input {
      flex: 1;
      height: 48px;
      min-width: 0;
      width: 100%;
      text-align: center;
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      border-radius: var(--radius-md, 12px);
      color: var(--text);
      font-family: inherit;
      font-size: 22px;
      font-weight: 800;
      box-sizing: border-box;
    }

    .logger-input:focus {
      outline: 2px solid var(--accent);
      border-color: transparent;
    }

    .notes-wrap {
      animation: noteFadeIn 0.2s ease-out;
    }

    @keyframes noteFadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .notes-textarea {
      width: 100%;
      box-sizing: border-box;
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      border-radius: var(--radius-md, 12px);
      color: var(--text);
      font-family: inherit;
      font-size: 13px;
      padding: 10px 14px;
      resize: vertical;
    }

    .notes-textarea:focus {
      outline: 2px solid var(--accent);
    }

    /* Footer con Botón Hecho grande accesible con el pulgar */
    .action-footer {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      box-sizing: border-box;
    }

    .notes-toggle-btn {
      height: 48px;
      padding: 0 12px;
      border-radius: var(--radius-md, 12px);
      background: transparent;
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      color: var(--text-subtle);
      font-family: inherit;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: all 0.15s;
      flex-shrink: 0;
      white-space: nowrap;
    }

    .notes-toggle-btn.active,
    .notes-toggle-btn:hover {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text);
    }

    .btn-hecho {
      flex: 1;
      height: 48px;
      min-width: 0;
      border-radius: var(--radius-md, 12px);
      background: var(--accent);
      border: none;
      color: var(--accent-contrast);
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.02em;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(15, 110, 86, 0.35);
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      box-sizing: border-box;
    }

    .btn-hecho:hover:not(:disabled) {
      background: var(--accent-hover);
      transform: translateY(-1px);
    }

    .btn-hecho:active:not(:disabled) {
      transform: scale(0.97);
    }

    .btn-hecho:disabled {
      opacity: 0.4;
      cursor: not-allowed;
      box-shadow: none;
    }

    .btn-hecho:focus-visible,
    .notes-toggle-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    @media (max-width: 400px) {
      .thumb-logger-container {
        padding: 12px 10px;
        gap: 10px;
      }
      .stepper-action-btn {
        width: 40px;
        height: 44px;
      }
      .logger-input {
        height: 44px;
        font-size: 20px;
      }
      .btn-hecho, .notes-toggle-btn {
        height: 44px;
      }
      .notes-toggle-btn span {
        display: none;
      }
      .notes-toggle-btn {
        width: 44px;
        padding: 0;
        justify-content: center;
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

  setLogged = output<Omit<SetLog, 'id'>>();

  private haptic = inject(HapticService);

  weight = signal(0);
  reps   = signal(10);
  notes  = signal('');
  showNotes = signal(false);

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
    this.haptic.trigger('medium');
    this.setLogged.emit({
      exerciseId:   this.exerciseId(),
      exerciseName: this.exerciseName(),
      setNumber:    this.setNumber(),
      weightKg:     this.weight(),
      repsDone:     this.reps(),
      completedAt:  new Date(),
      notes:        this.notes().trim() || undefined,
    });
    this.notes.set('');
    this.showNotes.set(false);
  }
}

