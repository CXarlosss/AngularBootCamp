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
      background: var(--surface-2, #1e293b);
      border: 1px solid var(--border, rgba(255,255,255,0.1));
      width: 100%;
      max-width: 400px;
      border-radius: var(--radius-lg, 24px);
      padding: 24px;
      color: var(--text, #fff);
      box-shadow: var(--shadow-lg);
    }
    h3 {
      font-size: 18px;
      margin: 0 0 4px;
      font-weight: 600;
    }
    .subtitle {
      font-size: 14px;
      color: var(--text-muted, #94a3b8);
      margin: 0 0 24px;
    }
    .inputs-grid {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;
    }
    .input-group {
      flex: 1;
    }
    label {
      display: block;
      font-size: 12px;
      color: var(--text-muted, #94a3b8);
      margin-bottom: 8px;
      font-weight: 500;
    }
    .stepper {
      display: flex;
      background: var(--surface, #0f172a);
      border: 1px solid var(--border, rgba(255,255,255,0.1));
      border-radius: var(--radius-md, 12px);
      overflow: hidden;
      height: 48px;
    }
    .stepper button {
      width: 44px;
      min-width: 44px;
      background: none;
      border: none;
      color: var(--text, #fff);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.2s;
    }
    .stepper button:hover {
      background: rgba(255,255,255,0.05);
    }
    .stepper button:focus-visible {
      outline: 2px inset var(--accent, #0F6E56);
    }
    .stepper input {
      flex: 1;
      width: 100%;
      background: none;
      border: none;
      color: var(--text, #fff);
      text-align: center;
      font-size: 18px;
      font-weight: 600;
      outline: none;
      font-variant-numeric: tabular-nums;
    }
    .actions {
      display: flex;
      gap: 12px;
    }
    .actions button {
      flex: 1;
      min-height: 48px;
      border-radius: var(--radius-md, 12px);
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s;
    }
    .cancel-btn {
      background: var(--surface, #334155);
      color: var(--text, #fff);
    }
    .cancel-btn:hover {
      background: var(--surface-hover, #475569);
    }
    .cancel-btn:focus-visible {
      outline: 2px solid var(--accent, #0F6E56);
    }
    .save-btn {
      background: var(--accent, #0F6E56);
      color: var(--accent-contrast, #fff);
    }
    .save-btn:hover {
      background: var(--accent-hover, #0b5643);
    }
    .save-btn:focus-visible {
      outline: 2px solid var(--accent, #0F6E56);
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
