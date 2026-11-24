import { Component, Input, Output, EventEmitter, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SetLog } from '../../../core/models/workout-log.model';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-set-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, FcIconComponent],
  template: `
    <button type="button" class="editor-backdrop" (click)="close.emit()" aria-label="Cerrar editor"></button>
    <div class="editor-wrap">
      <div class="editor-content" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <h3 id="editor-title">Editar Serie {{ set.setNumber }}</h3>
        <p class="subtitle">{{ set.exerciseName }}</p>
        
        <div class="inputs-grid">
          <!-- Peso -->
          <div class="input-group">
            <label id="label-weight" for="editor-weight">Peso (kg)</label>
            <div class="stepper">
              <button type="button" (click)="weight = Math.max(0, weight - 1)" aria-label="Disminuir peso 1 kg">
                <fc-icon name="minus" [size]="16" aria-hidden="true"></fc-icon>
              </button>
              <input id="editor-weight" type="number" [(ngModel)]="weight" aria-labelledby="label-weight" inputmode="decimal" />
              <button type="button" (click)="weight = weight + 1" aria-label="Aumentar peso 1 kg">
                <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
              </button>
            </div>
          </div>
          
          <!-- Reps -->
          <div class="input-group">
            <label id="label-reps" for="editor-reps">Repeticiones</label>
            <div class="stepper">
              <button type="button" (click)="reps = Math.max(0, reps - 1)" aria-label="Disminuir 1 repetición">
                <fc-icon name="minus" [size]="16" aria-hidden="true"></fc-icon>
              </button>
              <input id="editor-reps" type="number" [(ngModel)]="reps" aria-labelledby="label-reps" inputmode="numeric" />
              <button type="button" (click)="reps = reps + 1" aria-label="Aumentar 1 repetición">
                <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
              </button>
            </div>
          </div>
        </div>
        
        <div class="actions">
          <button type="button" class="cancel-btn" (click)="close.emit()">Cancelar</button>
          <button type="button" class="save-btn" (click)="saveSet()">Guardar</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .editor-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0,0,0,0.85);
      backdrop-filter: blur(4px);
      z-index: 2000;
      border: none;
      cursor: default;
    }
    .editor-wrap {
      position: fixed;
      inset: 0;
      z-index: 2001;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      pointer-events: none;
    }
    .editor-content {
      pointer-events: all;
      background: var(--surface-2);
      border: 1px solid var(--border, rgba(255,255,255,0.1));
      width: 100%;
      max-width: 400px;
      border-radius: var(--radius-lg, 24px);
      padding: 24px;
      color: var(--text);
      box-shadow: var(--shadow-lg);
    }
    h3 {
      font-size: 18px;
      margin: 0 0 4px;
      font-weight: 600;
    }
    .subtitle {
      font-size: 14px;
      color: var(--text-muted);
      margin: 0 0 24px;
    }
    .inputs-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-4);
      margin-bottom: var(--space-5);
    }
    @media (min-width: 400px) {
      .inputs-grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    .input-group {
      min-width: 0;
    }
    label {
      display: block;
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin-bottom: var(--space-2);
      font-weight: var(--font-weight-semibold);
    }
    .stepper {
      display: flex;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      overflow: hidden;
      min-height: var(--input-min-height, 48px);
    }
    .stepper button {
      width: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      min-height: var(--input-min-height, 48px);
      background: transparent;
      border: none;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard);
    }
    @media (hover: hover) {
      .stepper button:hover {
        background: var(--surface-hover);
      }
      .cancel-btn:hover {
        background: var(--surface-hover);
      }
    }
    .stepper button:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: -2px;
    }
    .stepper input {
      flex: 1;
      width: 100%;
      min-width: 0;
      background: transparent;
      border: none;
      color: var(--text);
      text-align: center;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-bold);
      font-variant-numeric: tabular-nums;
    }
    .stepper input:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: -2px;
    }
    .actions {
      display: flex;
      gap: var(--space-3);
    }
    .actions button {
      flex: 1;
      min-height: var(--input-min-height, 48px);
      border-radius: var(--radius-md);
      font-family: inherit;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
      border: none;
      transition: background var(--duration-fast) var(--ease-standard);
    }
    .cancel-btn {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .cancel-btn:focus-visible,
    .save-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }
    .save-btn {
      background: var(--accent);
      color: var(--accent-contrast);
    }
    .save-btn:hover {
      background: var(--accent-hover);
    }
    .save-btn:focus-visible {
      outline: 2px solid var(--accent);
    }
  `]
})
export class SetEditorComponent implements OnInit {
  @Input({ required: true }) set!: SetLog;
  @Output() save = new EventEmitter<{ weightKg: number, repsDone: number }>();
  @Output() close = new EventEmitter<void>();

  weight = 0;
  reps = 0;
  Math = Math;

  @HostListener('document:keydown.escape')
  onEscape() {
    this.close.emit();
  }

  ngOnInit() {
    this.weight = this.set.weightKg;
    this.reps = this.set.repsDone;
  }

  saveSet() {
    this.save.emit({
      weightKg: Number(this.weight),
      repsDone: Number(this.reps)
    });
  }
}
