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
                (click)="adjustWeight(-2.5)"
                aria-label="Restar 2.5 kg"
              >
                -2.5
              </button>
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustWeight(-0.5)"
                aria-label="Restar 0.5 kg"
              >
                −
              </button>
              <input
                id="edit-modal-weight"
                type="number"
                step="0.5"
                inputmode="decimal"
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
                +
              </button>
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustWeight(2.5)"
                aria-label="Añadir 2.5 kg"
              >
                +2.5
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
                (click)="adjustReps(-5)"
                aria-label="Restar 5 repeticiones"
              >
                -5
              </button>
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustReps(-1)"
                aria-label="Restar 1 repetición"
              >
                −
              </button>
              <input
                id="edit-modal-reps"
                type="number"
                min="1"
                max="100"
                inputmode="numeric"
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
                +
              </button>
              <button
                type="button"
                class="stepper-btn"
                (click)="adjustReps(5)"
                aria-label="Añadir 5 repeticiones"
              >
                +5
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
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: modalFadeIn 0.25s ease-out;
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
      background: #12151c;
      width: 100%;
      max-width: min(400px, calc(100vw - 24px));
      border-radius: var(--radius-lg, 16px);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      box-shadow: 0 40px 100px rgba(0, 0, 0, 0.9);
      overflow: hidden;
      position: relative;
      z-index: 2;
      box-sizing: border-box;
      animation: modalSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes modalSlideUp {
      from { transform: translateY(20px) scale(0.96); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }

    .edit-header {
      padding: 16px 20px 12px;
      border-bottom: 1px solid var(--border, rgba(255, 255, 255, 0.08));
    }

    .edit-header h3 {
      font-size: 18px;
      font-weight: 700;
      color: var(--text);
      margin: 0;
    }

    .edit-subtitle {
      font-size: var(--font-size-xs, 0.75rem);
      color: var(--text-subtle);
      margin-top: 4px;
      margin-bottom: 0;
    }

    .edit-body {
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-sizing: border-box;
    }

    .field-label {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
      margin-bottom: 8px;
      display: block;
    }

    .stepper-row {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
      box-sizing: border-box;
    }

    .stepper-btn {
      min-width: 40px;
      height: 44px;
      padding: 0 6px;
      border-radius: var(--radius-md, 12px);
      background: var(--surface-2);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      color: var(--text);
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s, transform 0.1s;
      flex-shrink: 0;
    }

    .stepper-btn:active {
      transform: scale(0.94);
    }

    .stepper-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .stepper-input {
      flex: 1;
      height: 44px;
      min-width: 0;
      text-align: center;
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      border-radius: var(--radius-md, 12px);
      color: var(--text);
      font-family: inherit;
      font-size: 18px;
      font-weight: 800;
    }

    .stepper-input:focus {
      outline: 2px solid var(--accent);
      border-color: transparent;
    }

    .edit-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 24px 20px;
      border-top: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      background: rgba(0, 0, 0, 0.2);
    }

    .btn-delete {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-md, 12px);
      border: 1px solid rgba(185, 28, 28, 0.4);
      background: rgba(185, 28, 28, 0.1);
      color: var(--danger);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s;
    }

    .btn-delete:hover {
      background: var(--danger);
      color: var(--text);
    }

    .btn-delete:focus-visible {
      outline: 2px solid var(--danger);
      outline-offset: 2px;
    }

    .footer-main-btns {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .btn-cancel {
      height: 44px;
      padding: 0 16px;
      border-radius: var(--radius-md, 12px);
      background: transparent;
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      color: var(--text-muted);
      font-family: inherit;
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
      transition: background 0.15s;
    }

    .btn-cancel:hover {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text);
    }

    .btn-save {
      height: 44px;
      padding: 0 20px;
      border-radius: var(--radius-md, 12px);
      background: var(--accent);
      border: none;
      color: var(--text);
      font-family: inherit;
      font-weight: 700;
      font-size: 14px;
      cursor: pointer;
      transition: background 0.15s, transform 0.1s;
    }

    .btn-save:hover {
      background: var(--accent-hover);
    }

    .btn-save:active {
      transform: scale(0.96);
    }

    .btn-save:focus-visible,
    .btn-cancel:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    @media (max-width: 380px) {
      .edit-header {
        padding: 14px 16px 10px;
      }
      .edit-body {
        padding: 14px 16px;
        gap: 14px;
      }
      .stepper-row {
        gap: 4px;
      }
      .stepper-btn {
        min-width: 34px;
        height: 40px;
        padding: 0 4px;
        font-size: 11px;
      }
      .stepper-input {
        height: 40px;
        font-size: 16px;
      }
      .edit-footer {
        padding: 14px 16px 16px;
      }
      .btn-cancel, .btn-save {
        padding: 0 12px;
        font-size: 13px;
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

