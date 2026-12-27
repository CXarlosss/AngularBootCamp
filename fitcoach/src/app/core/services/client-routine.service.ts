import { Injectable } from '@angular/core';
import { supabase } from '../supabase.client';
import { AssignedRoutine, Routine, RoutineDay, Exercise, ExerciseOverride, applyExerciseOverride } from '../models/routine.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ClientRoutineService {
  private sb = supabase;

  async getActiveRoutine(clientId: string): Promise<AssignedRoutine | null> {
    if (!clientId) return null;

    console.log('Buscando rutina para clientId:', clientId);

    const { data, error } = await this.sb
      .from('assigned_routines')
      .select(`
        id, client_id, start_date, status,
        assigned_exercise_overrides (
          id, assigned_routine_id, routine_exercise_id,
          sets, reps, target_weight, rest_seconds,
          target_rpe, target_rir, notes
        ),
        routines (
          id, name, goal, coach_id, is_template, created_at,
          routine_days (
            id, day_number, label,
            routine_exercises (
              id, catalog_exercise_id, exercise_name, sets, reps,
              target_weight, rest_seconds, notes
            )
          )
        )
      `)
      .eq('client_id', clientId)
      .eq('status', 'active')
      .order('start_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    console.log('Data:', data, 'Error:', error);

    if (error || !data) return null;
    if (!data.routines) return null;

    const overridesByExercise = new Map<string, ExerciseOverride>();
    for (const ov of ((data as any).assigned_exercise_overrides ?? [])) {
      overridesByExercise.set(ov.routine_exercise_id, {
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

    const r = data.routines as any;
    const routine: Routine = {
      id:         r.id,
      name:       r.name,
      goal:       r.goal,
      coachId:    r.coach_id,
      isTemplate: r.is_template,
      createdAt:  new Date(r.created_at),
      days: (r.routine_days ?? [])
        .sort((a: any, b: any) => a.day_number - b.day_number)
        .map((d: any): RoutineDay => ({
          id:        d.id,
          dayNumber: d.day_number,
          label:     d.label,
          exercises: (d.routine_exercises ?? []).map((e: any): Exercise => {
            const base: Exercise = {
              id:                e.id,
              catalogExerciseId: e.catalog_exercise_id ?? null,
              name:              e.exercise_name,
              sets:              e.sets,
              reps:              e.reps,
              targetWeight:      e.target_weight != null ? Number(e.target_weight) : undefined,
              restSeconds:       e.rest_seconds,
              notes:             e.notes ?? '',
            };
            return applyExerciseOverride(base, overridesByExercise.get(e.id));
          }),
        })),
    };

    return {
      id:        data.id,
      clientId:  data.client_id,
      routineId: routine.id,
      routine,
      startDate: new Date(data.start_date),
      status:    data.status as any,
    };
  }

  async getCompletedDays(clientId: string, routineId: string, startDate?: Date | string): Promise<string[]> {
    if (!clientId || !routineId) return [];
    
    let query = this.sb
      .from('completed_days')
      .select('day_id, completed_at')
      .eq('client_id', clientId)
      .eq('routine_id', routineId);

    if (startDate) {
      const dateStr = typeof startDate === 'string' 
        ? startDate 
        : startDate.toISOString().split('T')[0];
      query = query.gte('completed_at', dateStr);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching completed days:', error);
      return [];
    }

    return (data || []).map(row => row.day_id);
  }
}
