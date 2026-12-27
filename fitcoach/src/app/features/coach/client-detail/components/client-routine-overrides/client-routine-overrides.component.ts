import { Component, Input, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { supabase } from '../../../../../core/supabase.client';
import {
  AssignedExerciseOverrideService,
  ExerciseOverrideDelta,
} from '../../../../../core/services/assigned-exercise-override.service';
import { ExerciseOverride } from '../../../../../core/models/routine.model';
import { ToastService } from '../../../../../shared/services/toast/toast.service';
import { FcIconComponent } from '../../../../../shared/components/icon/fc-icon.component';

interface EditableExerciseOverrideRow {
  id: string;
  name: string;
  baseSets: number;
  baseReps: number;
  baseWeight: number | null;
  baseRestSeconds: number;
  baseNotes: string;
  // Valores del formulario ('' = hereda plantilla / NULL en BD)
  sets: string;
  reps: string;
  targetWeight: string;
  restSeconds: string;
  targetRpe: string;
  targetRir: string;
  notes: string;
  hasOverride: boolean;
  saving: boolean;
}

interface EditableDayGroup {
  id: string;
  dayNumber: number;
  label: string;
  exercises: EditableExerciseOverrideRow[];
}

@Component({
  selector: 'app-client-routine-overrides',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, FcIconComponent],
  template: `
    <div class="overrides-container">
      @if (loading()) {
        <div class="skeleton-box" aria-busy="true" aria-label="Cargando rutina del atleta"></div>
      } @else if (!assignedRoutineId()) {
        <div class="empty-state">
          <fc-icon name="clipboard-list" [size]="32" aria-hidden="true"></fc-icon>
          <p>Este atleta todavía no tiene una rutina activa asignada.</p>
        </div>
      } @else {
        <header class="routine-banner">
          <div>
            <h2 class="routine-title">{{ routineName() }}</h2>
            <p class="routine-hint">
              Ajusta solo lo que quieras personalizar para este atleta. Los campos vacíos heredan la plantilla base sin modificarla para otros clientes.
            </p>
          </div>
        </header>

        @for (day of days(); track day.id) {
          <section class="day-card">
            <h3 class="day-title">Día {{ day.dayNumber }} · {{ day.label || 'Entrenamiento' }}</h3>

            <div class="exercise-list">
              @for (ex of day.exercises; track ex.id) {
                <article class="ex-card" [class.customized]="ex.hasOverride">
                  <div class="ex-top">
                    <div>
                      <h4 class="ex-title">{{ ex.name }}</h4>
                      <span class="ex-base tabular-nums">
                        Plantilla: {{ ex.baseSets }}×{{ ex.baseReps }}
                        @if (ex.baseWeight != null) { · {{ ex.baseWeight }} kg }
                        · {{ ex.baseRestSeconds }} s
                      </span>
                    </div>
                    @if (ex.hasOverride) {
                      <span class="override-badge">Personalizado</span>
                    }
                  </div>

                  <div class="fields-grid">
                    <label class="field">
                      <span>Series</span>
                      <input
                        type="number"
                        min="1"
                        inputmode="numeric"
                        [placeholder]="ex.baseSets.toString()"
                        [(ngModel)]="ex.sets"
                      />
                    </label>

                    <label class="field">
                      <span>Reps / rango</span>
                      <input
                        type="text"
                        [placeholder]="ex.baseReps.toString() + ' (ej. 8-10)'"
                        [(ngModel)]="ex.reps"
                      />
                    </label>

                    <label class="field">
                      <span>Peso obj. (kg)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        inputmode="decimal"
                        [placeholder]="ex.baseWeight != null ? ex.baseWeight.toString() : '—'"
                        [(ngModel)]="ex.targetWeight"
                      />
                    </label>

                    <label class="field">
                      <span>Descanso (s)</span>
                      <input
                        type="number"
                        step="15"
                        min="0"
                        inputmode="numeric"
                        [placeholder]="ex.baseRestSeconds.toString()"
                        [(ngModel)]="ex.restSeconds"
                      />
                    </label>

                    <label class="field">
                      <span>RPE (1-10)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="10"
                        inputmode="decimal"
                        placeholder="—"
                        [(ngModel)]="ex.targetRpe"
                      />
                    </label>

                    <label class="field">
                      <span>RIR (0-10)</span>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        inputmode="numeric"
                        placeholder="—"
                        [(ngModel)]="ex.targetRir"
                      />
                    </label>
                  </div>

                  <label class="field notes-field">
                    <span>Nota personalizada para este atleta</span>
                    <input
                      type="text"
                      [placeholder]="ex.baseNotes || 'Hereda la nota de la plantilla...'"
                      [(ngModel)]="ex.notes"
                    />
                  </label>

                  <div class="ex-actions">
                    @if (ex.hasOverride) {
                      <button
                        type="button"
                        class="btn-reset"
                        [disabled]="ex.saving"
                        (click)="resetExercise(ex)"
                      >
                        Restaurar plantilla
                      </button>
                    }
                    <button
                      type="button"
                      class="btn-save"
                      [disabled]="ex.saving"
                      (click)="saveExercise(ex)"
                    >
                      {{ ex.saving ? 'Guardando...' : 'Guardar ajuste' }}
                    </button>
                  </div>
                </article>
              }
            </div>
          </section>
        }
      }
    </div>
  `,
  styles: [`
    .overrides-container {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .routine-banner {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
    }

    .routine-title {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
    }

    .routine-hint {
      margin: 0;
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      line-height: 1.45;
    }

    .day-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .day-title {
      margin: 0;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .exercise-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .ex-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .ex-card.customized {
      border-color: var(--accent-text);
    }

    .ex-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .ex-title {
      margin: 0;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .ex-base {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
    }

    .override-badge {
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      font-size: 11px;
      font-weight: var(--font-weight-bold);
      padding: 2px 8px;
      border-radius: var(--radius-full);
    }

    .fields-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: var(--space-2);
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 11px;
      font-weight: var(--font-weight-semibold);
      color: var(--text-subtle);
    }

    .field input {
      width: 100%;
      box-sizing: border-box;
      min-height: 38px;
      padding: 6px 10px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-sm);
    }

    .ex-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .btn-save,
    .btn-reset {
      min-height: 36px;
      padding: 6px 14px;
      border-radius: var(--radius-sm);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
    }

    .btn-save {
      background: var(--accent);
      color: var(--accent-contrast);
      border: none;
    }

    .btn-reset {
      background: transparent;
      color: var(--text-muted);
      border: 1px solid var(--border);
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-10) var(--space-4);
      color: var(--text-subtle);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      text-align: center;
    }

    .skeleton-box {
      height: 180px;
      border-radius: var(--radius-lg);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
  `],
})
export class ClientRoutineOverridesComponent implements OnInit {
  @Input({ required: true }) clientId!: string;

  private overrideSvc = inject(AssignedExerciseOverrideService);
  private toast = inject(ToastService);
  private sb = supabase;

  loading = signal(true);
  assignedRoutineId = signal<string | null>(null);
  routineName = signal<string>('');
  days = signal<EditableDayGroup[]>([]);

  async ngOnInit(): Promise<void> {
    await this.loadActiveAssignment();
  }

  private async loadActiveAssignment(): Promise<void> {
    this.loading.set(true);
    try {
      const { data, error } = await this.sb
        .from('assigned_routines')
        .select(`
          id,
          routines (
            id, name,
            routine_days (
              id, day_number, label,
              routine_exercises (
                id, exercise_name, sets, reps, target_weight, rest_seconds, notes
              )
            )
          ),
          assigned_exercise_overrides (
            id, assigned_routine_id, routine_exercise_id,
            sets, reps, target_weight, rest_seconds, target_rpe, target_rir, notes
          )
        `)
        .eq('client_id', this.clientId)
        .eq('status', 'active')
        .order('start_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !data || !(data as any).routines) {
        this.assignedRoutineId.set(null);
        this.days.set([]);
        return;
      }

      const row = data as any;
      this.assignedRoutineId.set(row.id);
      this.routineName.set(row.routines.name ?? 'Rutina asignada');

      const ovMap = new Map<string, ExerciseOverride>();
      for (const ov of row.assigned_exercise_overrides ?? []) {
        ovMap.set(ov.routine_exercise_id, {
          id: ov.id,
          assignedRoutineId: ov.assigned_routine_id,
          routineExerciseId: ov.routine_exercise_id,
          sets: ov.sets ?? null,
          reps: ov.reps ?? null,
          targetWeight: ov.target_weight != null ? Number(ov.target_weight) : null,
          restSeconds: ov.rest_seconds ?? null,
          targetRpe: ov.target_rpe != null ? Number(ov.target_rpe) : null,
          targetRir: ov.target_rir ?? null,
          notes: ov.notes ?? null,
        });
      }

      const mappedDays: EditableDayGroup[] = (row.routines.routine_days ?? [])
        .sort((a: any, b: any) => a.day_number - b.day_number)
        .map((d: any) => ({
          id: d.id,
          dayNumber: d.day_number,
          label: d.label ?? '',
          exercises: (d.routine_exercises ?? []).map((e: any): EditableExerciseOverrideRow => {
            const ov = ovMap.get(e.id);
            return {
              id: e.id,
              name: e.exercise_name,
              baseSets: e.sets,
              baseReps: e.reps,
              baseWeight: e.target_weight != null ? Number(e.target_weight) : null,
              baseRestSeconds: e.rest_seconds,
              baseNotes: e.notes ?? '',
              sets: ov?.sets != null ? String(ov.sets) : '',
              reps: ov?.reps ?? '',
              targetWeight: ov?.targetWeight != null ? String(ov.targetWeight) : '',
              restSeconds: ov?.restSeconds != null ? String(ov.restSeconds) : '',
              targetRpe: ov?.targetRpe != null ? String(ov.targetRpe) : '',
              targetRir: ov?.targetRir != null ? String(ov.targetRir) : '',
              notes: ov?.notes ?? '',
              hasOverride: !!ov,
              saving: false,
            };
          }),
        }));

      this.days.set(mappedDays);
    } finally {
      this.loading.set(false);
    }
  }

  private parseOptionalNumber(raw: string): number | null {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }

  async saveExercise(ex: EditableExerciseOverrideRow): Promise<void> {
    const assignmentId = this.assignedRoutineId();
    if (!assignmentId) return;

    const delta: ExerciseOverrideDelta = {
      sets: this.parseOptionalNumber(ex.sets),
      reps: ex.reps.trim() || null,
      targetWeight: this.parseOptionalNumber(ex.targetWeight),
      restSeconds: this.parseOptionalNumber(ex.restSeconds),
      targetRpe: this.parseOptionalNumber(ex.targetRpe),
      targetRir: this.parseOptionalNumber(ex.targetRir),
      notes: ex.notes.trim() || null,
    };

    ex.saving = true;
    try {
      const saved = await this.overrideSvc.saveOverride(assignmentId, ex.id, delta);
      ex.hasOverride = !!saved;
      this.toast.success(
        saved ? 'Ajuste guardado' : 'Plantilla restaurada',
        saved
          ? `Se personalizó "${ex.name}" solo para este atleta.`
          : `"${ex.name}" vuelve a heredar los valores de la plantilla.`
      );
    } catch {
      this.toast.error('Error', 'No se pudo guardar el ajuste personalizado.');
    } finally {
      ex.saving = false;
      this.days.update((d) => [...d]);
    }
  }

  async resetExercise(ex: EditableExerciseOverrideRow): Promise<void> {
    const assignmentId = this.assignedRoutineId();
    if (!assignmentId) return;

    ex.saving = true;
    try {
      await this.overrideSvc.resetOverride(assignmentId, ex.id);
      ex.sets = '';
      ex.reps = '';
      ex.targetWeight = '';
      ex.restSeconds = '';
      ex.targetRpe = '';
      ex.targetRir = '';
      ex.notes = '';
      ex.hasOverride = false;
      this.toast.success('Plantilla restaurada', `"${ex.name}" vuelve a usar la plantilla base.`);
    } catch {
      this.toast.error('Error', 'No se pudo restaurar el ejercicio.');
    } finally {
      ex.saving = false;
      this.days.update((d) => [...d]);
    }
  }
}

