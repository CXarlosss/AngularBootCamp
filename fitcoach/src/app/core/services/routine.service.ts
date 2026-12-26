import { Injectable, inject } from '@angular/core';
import { supabase } from '../supabase.client';
import { Routine, RoutineDay, Exercise } from '../models/routine.model';
import { environment } from '../../../environments/environment';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class RoutineService {
  private sb = supabase;
  private notifSvc = inject(NotificationService);

  async saveRoutine(routine: Routine): Promise<Routine> {
    // Guardamos rutina + días + ejercicios en transacción lógica
    const { error: rErr } = await this.sb.from('routines').upsert({
      id:          routine.id,
      name:        routine.name,
      goal:        routine.goal,
      coach_id:    routine.coachId,
      is_template: routine.isTemplate,
      created_at:  routine.createdAt.toISOString(),
    });
    if (rErr) throw rErr;

    for (const day of routine.days) {
      const { error: dErr } = await this.sb.from('routine_days').upsert({
        id:         day.id,
        routine_id: routine.id,
        day_number: day.dayNumber,
        label:      day.label,
      });
      if (dErr) throw dErr;

      for (const ex of day.exercises) {
        const exerciseId = ex.id && ex.id.trim() !== '' ? ex.id : crypto.randomUUID();

        const { error: exError } = await this.sb.from('routine_exercises').upsert({
          id:                  exerciseId,
          day_id:              day.id,
          catalog_exercise_id: ex.catalogExerciseId ?? null,
          exercise_name:       ex.name,
          sets:                ex.sets,
          reps:                ex.reps,
          target_weight:       ex.targetWeight ?? null,
          rest_seconds:        ex.restSeconds,
          notes:               ex.notes ?? '',
        });

        if (exError) {
          console.error(`[RoutineService] Error al guardar el ejercicio ${ex.name}:`, exError);
          throw new Error(`Fallo al guardar el ejercicio ${ex.name}: ${exError.message}`);
        }
      }
    }
    return routine;
  }

  async assignToClients(routineId: string, clientIds: string[]): Promise<void> {
    if (!clientIds || clientIds.length === 0) return;

    // Desactivar rutinas activas anteriores de estos clientes para que la nueva semana/rutina sea la única activa
    try {
      await this.sb
        .from('assigned_routines')
        .update({ status: 'completed' })
        .in('client_id', clientIds)
        .eq('status', 'active');
    } catch (archiveErr) {
      console.warn('[RoutineService] Advertencia al archivar rutinas anteriores:', archiveErr);
    }

    const rows = clientIds.map(clientId => ({
      id:         crypto.randomUUID(),
      routine_id: routineId,
      client_id:  clientId,
      start_date: new Date().toISOString().split('T')[0],
      status:     'active',
    }));
    const { error } = await this.sb.from('assigned_routines').insert(rows);
    if (error) throw error;

    // Notificar a cada cliente
    try {
      const { data: routine } = await this.sb
        .from('routines')
        .select('name')
        .eq('id', routineId)
        .single();
      
      const routineName = routine?.name || 'Nueva rutina';

      for (const clientId of clientIds) {
        await this.notifSvc.create(
          clientId,
          'routine_assigned',
          '📋 Nueva rutina asignada',
          `Tu entrenador te ha asignado: ${routineName}`,
          { routine_id: routineId }
        );
      }
    } catch (e) {
      console.error('[RoutineService] Error al notificar clientes:', e);
    }
  }

  async getCoachTemplates(coachId: string): Promise<Routine[]> {
    const { data, error } = await this.sb
      .from('routines')
      .select(`
        *,
        routine_days (
          *,
          routine_exercises (*)
        )
      `)
      .eq('coach_id', coachId)
      .eq('is_template', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []).map(this.mapRow);
  }

  private mapRow(row: any): Routine {
    return {
      id:          row.id,
      name:        row.name,
      goal:        row.goal,
      coachId:     row.coach_id,
      isTemplate:  row.is_template,
      createdAt:   new Date(row.created_at),
      days: (row.routine_days ?? [])
        .sort((a: any, b: any) => a.day_number - b.day_number)
        .map((d: any): RoutineDay => ({
          id:        d.id,
          dayNumber: d.day_number,
          label:     d.label,
          exercises: (d.routine_exercises ?? []).map((e: any): Exercise => ({
            id:                e.id,
            catalogExerciseId: e.catalog_exercise_id ?? null,
            name:              e.exercise_name,
            sets:              e.sets,
            reps:              e.reps,
            targetWeight:      e.target_weight ?? undefined,
            restSeconds:       e.rest_seconds,
            notes:             e.notes,
          })),
        })),
    };
  }
}
