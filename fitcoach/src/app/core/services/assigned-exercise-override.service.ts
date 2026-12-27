import { Injectable } from '@angular/core';
import { supabase } from '../supabase.client';
import { ExerciseOverride } from '../models/routine.model';

export interface ExerciseOverrideDelta {
  sets?: number | null;
  reps?: string | null;
  targetWeight?: number | null;
  restSeconds?: number | null;
  targetRpe?: number | null;
  targetRir?: number | null;
  notes?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AssignedExerciseOverrideService {
  private sb = supabase;

  async getOverridesForAssignment(assignedRoutineId: string): Promise<ExerciseOverride[]> {
    const { data, error } = await this.sb
      .from('assigned_exercise_overrides')
      .select(
        'id, assigned_routine_id, routine_exercise_id, sets, reps, target_weight, rest_seconds, target_rpe, target_rir, notes'
      )
      .eq('assigned_routine_id', assignedRoutineId);

    if (error) {
      console.error('[AssignedExerciseOverrideService] Error cargando overrides:', error.message);
      throw error;
    }

    return (data ?? []).map((row) => this.mapRow(row));
  }

  /**
   * Guarda únicamente los deltas personalizados para un atleta y ejercicio concretos.
   * Si todos los campos son null, borra el override para volver a heredar la plantilla.
   */
  async saveOverride(
    assignedRoutineId: string,
    routineExerciseId: string,
    delta: ExerciseOverrideDelta
  ): Promise<ExerciseOverride | null> {
    const cleanReps = delta.reps != null && delta.reps.trim() !== '' ? delta.reps.trim() : null;
    const cleanNotes = delta.notes != null && delta.notes.trim() !== '' ? delta.notes.trim() : null;

    const payload = {
      assigned_routine_id: assignedRoutineId,
      routine_exercise_id: routineExerciseId,
      sets: delta.sets ?? null,
      reps: cleanReps,
      target_weight: delta.targetWeight ?? null,
      rest_seconds: delta.restSeconds ?? null,
      target_rpe: delta.targetRpe ?? null,
      target_rir: delta.targetRir ?? null,
      notes: cleanNotes,
    };

    const isEmptyDelta =
      payload.sets === null &&
      payload.reps === null &&
      payload.target_weight === null &&
      payload.rest_seconds === null &&
      payload.target_rpe === null &&
      payload.target_rir === null &&
      payload.notes === null;

    if (isEmptyDelta) {
      await this.resetOverride(assignedRoutineId, routineExerciseId);
      return null;
    }

    const { data, error } = await this.sb
      .from('assigned_exercise_overrides')
      .upsert(payload, { onConflict: 'assigned_routine_id,routine_exercise_id' })
      .select(
        'id, assigned_routine_id, routine_exercise_id, sets, reps, target_weight, rest_seconds, target_rpe, target_rir, notes'
      )
      .single();

    if (error) {
      console.error('[AssignedExerciseOverrideService] Error guardando override:', error.message);
      throw error;
    }

    return this.mapRow(data);
  }

  async resetOverride(assignedRoutineId: string, routineExerciseId: string): Promise<void> {
    const { error } = await this.sb
      .from('assigned_exercise_overrides')
      .delete()
      .eq('assigned_routine_id', assignedRoutineId)
      .eq('routine_exercise_id', routineExerciseId);

    if (error) {
      console.error('[AssignedExerciseOverrideService] Error eliminando override:', error.message);
      throw error;
    }
  }

  private mapRow(row: any): ExerciseOverride {
    return {
      id: row.id,
      assignedRoutineId: row.assigned_routine_id,
      routineExerciseId: row.routine_exercise_id,
      sets: row.sets ?? null,
      reps: row.reps ?? null,
      targetWeight: row.target_weight != null ? Number(row.target_weight) : null,
      restSeconds: row.rest_seconds ?? null,
      targetRpe: row.target_rpe != null ? Number(row.target_rpe) : null,
      targetRir: row.target_rir ?? null,
      notes: row.notes ?? null,
    };
  }
}

