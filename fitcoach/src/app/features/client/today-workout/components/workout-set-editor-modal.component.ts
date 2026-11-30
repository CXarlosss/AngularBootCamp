import { Component, ChangeDetectionStrategy, input, output, signal, effect, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SetLog } from '../../../../core/models/workout-log.model';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-workout-set-editor-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, FcIconComponent],
  template: `
    <div class="edit-overlay">
      <button
        type="button"
        class="edit-backdrop-btn"
        (click)="closed.emit()"
        aria-label="Cerrar modal de edición"
      ></button>

      <div class="edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
        <header class="edit-header">
          <h3 id="edit-modal-title">Editar Serie {{ set().setNumber }}</h3>
          <p class="edit-subtitle">{{ set().exerciseName }}</p>
        </header>

        <div class="edit-body">
          <!-- Campo Peso -->
          <div class="edit-field">
            <label for="edit-modal-weight" class="field-label">Peso (kg)</label>
            <div class="stepper-row">
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustWeight(-0.5)"
                aria-label="Restar 0.5 kg"
              >
                −0.5
              </button>
              <input
                id="edit-modal-weight"
                type="number"
                step="0.5"
                inputmode="decimal"
                autocomplete="off"
                class="stepper-input tabular-nums"
                [ngModel]="editWeight()"
                (ngModelChange)="editWeight.set(+$event)"
              />
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustWeight(0.5)"
                aria-label="Añadir 0.5 kg"
              >
                +0.5
              </button>
            </div>
            <div class="coarse-row">
              <button
                type="button"
                class="stepper-btn coarse"
                (click)="adjustWeight(-2.5)"
                aria-label="Restar 2.5 kg"
              >
                −2.5 kg
              </button>
              <button
                type="button"
                class="stepper-btn coarse"
                (click)="adjustWeight(2.5)"
                aria-label="Añadir 2.5 kg"
              >
                +2.5 kg
              </button>
            </div>
          </div>

          <!-- Campo Repeticiones -->
          <div class="edit-field">
            <label for="edit-modal-reps" class="field-label">Repeticiones</label>
            <div class="stepper-row">
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustReps(-1)"
                aria-label="Restar 1 repetición"
              >
                −1
              </button>
              <input
                id="edit-modal-reps"
                type="number"
                min="1"
                max="100"
                inputmode="numeric"
                autocomplete="off"
                class="stepper-input tabular-nums"
                [ngModel]="editReps()"
                (ngModelChange)="editReps.set(+$event)"
              />
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustReps(1)"
                aria-label="Añadir 1 repetición"
              >
                +1
              </button>
            </div>
            <div class="coarse-row">
              <button
                type="button"
                class="stepper-btn coarse"
                (click)="adjustReps(-5)"
                aria-label="Restar 5 repeticiones"
              >
                −5 reps
              </button>
              <button
                type="button"
                class="stepper-btn coarse"
                (click)="adjustReps(5)"
                aria-label="Añadir 5 repeticiones"
              >
                +5 reps
              </button>
            </div>
          </div>
        </div>

        <footer class="edit-footer">
          <button
            type="button"
            class="btn-delete"
            (click)="deleted.emit(set())"
            aria-label="Eliminar serie"
            title="Eliminar serie"
          >
            <fc-icon name="trash-2" [size]="18" aria-hidden="true"></fc-icon>
          </button>

          <div class="footer-main-btns">
            <button type="button" class="btn-cancel" (click)="closed.emit()">
              Cancelar
            </button>
            <button type="button" class="btn-save" (click)="save()">
              Guardar
            </button>
          </div>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .edit-overlay {
      position: fixed;
      inset: 0;
      z-index: 2000;
      background: rgba(8, 10, 15, 0.72);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 0;
      box-sizing: border-box;
      animation: modalFadeIn var(--duration-normal) var(--ease-out);
    }

    @media (min-width: 640px) {
      .edit-overlay {
        align-items: center;
        padding: var(--space-5);
      }
    }

    @keyframes modalFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .edit-backdrop-btn {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      border: none;
      cursor: pointer;
      z-index: 1;
    }

    .edit-modal {
      background: var(--surface);
      width: 100%;
      max-width: 100%;
      max-height: 90dvh;
      overflow-y: auto;
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
      border: 1px solid var(--border);
      box-shadow: var(--shadow-lg);
      position: relative;
      z-index: 2;
      box-sizing: border-box;
      animation: modalSlideUp var(--duration-slow) var(--ease-out);
    }

    @media (min-width: 640px) {
      .edit-modal {
        max-width: min(420px, calc(100vw - var(--space-8)));
        border-radius: var(--radius-lg);
      }
    }

    @keyframes modalSlideUp {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .edit-header {
      padding: var(--space-4) var(--space-5) var(--space-3);
      border-bottom: 1px solid var(--border);
    }

    .edit-header h3 {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-bold);
      color: var(--text);
      margin: 0;
    }

    .edit-subtitle {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      margin: var(--space-1) 0 0;
    }

    .edit-body {
      padding: var(--space-4) var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      box-sizing: border-box;
    }

    .edit-field {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .field-label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-muted);
      display: block;
    }

    .stepper-row {
      display: flex;
      align-items: center;
      gap: var(--touch-target-gap, 8px);
      width: 100%;
      box-sizing: border-box;
    }

    .coarse-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--touch-target-gap, 8px);
      width: 100%;
      box-sizing: border-box;
    }

    .stepper-btn {
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      height: var(--input-min-height, 48px);
      padding: 0 var(--space-3);
      border-radius: var(--radius-md);
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
      flex-shrink: 0;
      box-sizing: border-box;
    }

    .stepper-btn.coarse {
      height: var(--touch-target-min, 44px);
      color: var(--text-muted);
    }

    @media (hover: hover) {
      .stepper-btn:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
    }

    .stepper-btn:active {
      transform: scale(0.95);
    }

    .stepper-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .stepper-input {
      flex: 1;
      height: var(--input-min-height, 48px);
      min-width: 0;
      text-align: center;
      background: var(--bg-subtle);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-extrabold);
      box-sizing: border-box;
    }

    .stepper-input:focus {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
      border-color: var(--border-focus);
    }

    .edit-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4) var(--space-5) max(var(--space-5), env(safe-area-inset-bottom, 0px));
      border-top: 1px solid var(--border);
      background: var(--bg-subtle);
      box-sizing: border-box;
    }

    .btn-delete {
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      width: var(--touch-target-min, 44px);
      height: var(--touch-target-min, 44px);
      border-radius: var(--radius-md);
      border: 1px solid var(--danger-text);
      background: var(--badge-danger-bg);
      color: var(--badge-danger-text);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
    }

    @media (hover: hover) {
      .btn-delete:hover {
        background: var(--danger);
        color: var(--danger-contrast);
      }
    }

    .btn-delete:focus-visible {
      outline: var(--focus-ring-width) solid var(--danger-text);
      outline-offset: var(--focus-ring-offset);
    }

    .footer-main-btns {
      display: flex;
      align-items: center;
      gap: var(--touch-target-gap, 8px);
    }

    .btn-cancel {
      min-height: var(--touch-target-min, 44px);
      padding: 0 var(--space-4);
      border-radius: var(--radius-md);
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-family: inherit;
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-base);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
    }

    @media (hover: hover) {
      .btn-cancel:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
      .btn-save:hover {
        background: var(--accent-hover);
      }
    }

    .btn-save {
      min-height: var(--touch-target-min, 44px);
      padding: 0 var(--space-5);
      border-radius: var(--radius-md);
      background: var(--accent);
      border: none;
      color: var(--accent-contrast);
      font-family: inherit;
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-base);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
    }

    .btn-save:active {
      transform: scale(0.96);
    }

    .btn-save:focus-visible,
    .btn-cancel:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    @media (prefers-reduced-motion: reduce) {
      .edit-overlay,
      .edit-modal,
      .stepper-btn,
      .btn-delete,
      .btn-cancel,
      .btn-save {
        animation: none !important;
        transition: none !important;
      }
    }
  `]
})
export class WorkoutSetEditorModalComponent {
  set = input.required<SetLog>();

  saved = output<{ set: SetLog; weightKg: number; repsDone: number }>();
  deleted = output<SetLog>();
  closed = output<void>();

  editWeight = signal(0);
  editReps = signal(10);

  constructor() {
    effect(() => {
      const s = this.set();
      if (s) {
        this.editWeight.set(s.weightKg);
        this.editReps.set(s.repsDone);
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  adjustWeight(delta: number): void {
    this.editWeight.update(w => Math.max(0, Math.round((w + delta) * 10) / 10));
  }

  adjustReps(delta: number): void {
    this.editReps.update(r => Math.max(1, r + delta));
  }

  save(): void {
    this.saved.emit({
      set: this.set(),
      weightKg: this.editWeight(),
      repsDone: this.editReps()
    });
  }
}

