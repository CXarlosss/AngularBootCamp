import {
  Component, input, output,
  ChangeDetectionStrategy
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Exercise } from '../../../core/models/routine.model';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-exercise-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, FcIconComponent],
  styleUrl: './exercise-row.component.css',
  template: `
    <article class="exercise-row" [attr.aria-label]="'Ejercicio ' + (index() + 1) + ': ' + exercise().name">
      <!-- Cabecera: índice + nombre + controles táctiles subir/bajar/eliminar -->
      <div class="ex-header">
        <span class="ex-index tabular-nums" aria-hidden="true">{{ index() + 1 }}</span>
        <h3 class="ex-name">{{ exercise().name }}</h3>

        <div class="ex-actions" role="group" [attr.aria-label]="'Acciones para ' + exercise().name">
          <button
            type="button"
            class="ex-action-btn"
            [disabled]="index() === 0"
            (click)="moved.emit(-1)"
            [attr.aria-label]="'Subir ' + exercise().name"
            title="Subir ejercicio"
          >
            <fc-icon name="chevron-up" [size]="18" aria-hidden="true"></fc-icon>
          </button>

          <button
            type="button"
            class="ex-action-btn"
            [disabled]="isLast()"
            (click)="moved.emit(1)"
            [attr.aria-label]="'Bajar ' + exercise().name"
            title="Bajar ejercicio"
          >
            <fc-icon name="chevron-down" [size]="18" aria-hidden="true"></fc-icon>
          </button>

          <button
            type="button"
            class="ex-action-btn danger"
            (click)="removed.emit()"
            [attr.aria-label]="'Eliminar ' + exercise().name"
            title="Eliminar ejercicio"
          >
            <fc-icon name="trash-2" [size]="17" aria-hidden="true"></fc-icon>
          </button>
        </div>
      </div>

      <!-- Grid adaptable de métricas (1 col estrecho / 2x2 móvil / 4 col escritorio) -->
      <div class="ex-metrics-grid">
        <!-- Series -->
        <div class="ex-field">
          <span class="field-label" [id]="'sets-lbl-' + exercise().id">Series</span>
          <div class="stepper" role="group" [attr.aria-labelledby]="'sets-lbl-' + exercise().id">
            <button
              type="button"
              class="stepper-btn"
              (click)="adjust('sets', -1)"
              [attr.aria-label]="'Disminuir series de ' + exercise().name"
            >
              <fc-icon name="minus" [size]="16" aria-hidden="true"></fc-icon>
            </button>
            <span class="stepper-val tabular-nums">{{ exercise().sets }}</span>
            <button
              type="button"
              class="stepper-btn"
              (click)="adjust('sets', 1)"
              [attr.aria-label]="'Aumentar series de ' + exercise().name"
            >
              <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
            </button>
          </div>
        </div>

        <!-- Reps -->
        <div class="ex-field">
          <span class="field-label" [id]="'reps-lbl-' + exercise().id">Reps</span>
          <div class="stepper" role="group" [attr.aria-labelledby]="'reps-lbl-' + exercise().id">
            <button
              type="button"
              class="stepper-btn"
              (click)="adjust('reps', -1)"
              [attr.aria-label]="'Disminuir repeticiones de ' + exercise().name"
            >
              <fc-icon name="minus" [size]="16" aria-hidden="true"></fc-icon>
            </button>
            <span class="stepper-val tabular-nums">{{ exercise().reps }}</span>
            <button
              type="button"
              class="stepper-btn"
              (click)="adjust('reps', 1)"
              [attr.aria-label]="'Aumentar repeticiones de ' + exercise().name"
            >
              <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
            </button>
          </div>
        </div>

        <!-- Peso objetivo -->
        <div class="ex-field">
          <label class="field-label" [for]="'weight-' + exercise().id">Peso obj. (kg)</label>
          <input
            [id]="'weight-' + exercise().id"
            type="number"
            inputmode="decimal"
            step="2.5"
            min="0"
            placeholder="0"
            class="metric-input tabular-nums"
            [ngModel]="exercise().targetWeight ?? ''"
            (ngModelChange)="onWeightChange($event)"
          />
        </div>

        <!-- Descanso -->
        <div class="ex-field">
          <label class="field-label" [for]="'rest-' + exercise().id">Descanso</label>
          <select
            [id]="'rest-' + exercise().id"
            [ngModel]="exercise().restSeconds"
            (ngModelChange)="emit('restSeconds', +$event)"
            class="metric-select tabular-nums"
          >
            <option [value]="30">30 s</option>
            <option [value]="60">1 min</option>
            <option [value]="90">1:30 min</option>
            <option [value]="120">2 min</option>
            <option [value]="180">3 min</option>
          </select>
        </div>
      </div>

      <!-- Nota para el atleta -->
      <div class="ex-notes-wrap">
        <label class="sr-only" [for]="'notes-' + exercise().id">
          Nota del entrenador para {{ exercise().name }}
        </label>
        <input
          [id]="'notes-' + exercise().id"
          type="text"
          placeholder="Nota técnica para el cliente (tempo, RPE, pausa)..."
          class="ex-notes"
          [ngModel]="exercise().notes ?? ''"
          (ngModelChange)="emit('notes', $event)"
        />
      </div>
    </article>
  `,
})
export class ExerciseRowComponent {
  exercise = input.required<Exercise>();
  index    = input.required<number>();
  isLast   = input<boolean>(false);

  updated = output<Partial<Exercise>>();
  removed = output<void>();
  moved   = output<-1 | 1>();

  adjust(field: 'sets' | 'reps', delta: number): void {
    const current = this.exercise()[field];
    this.updated.emit({ [field]: Math.max(1, current + delta) });
  }

  onWeightChange(raw: string | number | null): void {
    if (raw === '' || raw === null || raw === undefined) {
      this.updated.emit({ targetWeight: undefined });
      return;
    }
    const parsed = Number(raw);
    this.updated.emit({ targetWeight: Number.isNaN(parsed) ? undefined : Math.max(0, parsed) });
  }

  emit<K extends keyof Exercise>(field: K, value: Exercise[K]): void {
    this.updated.emit({ [field]: value });
  }
}
