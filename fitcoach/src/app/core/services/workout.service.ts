import { Injectable, inject } from '@angular/core';
import { supabase } from '../supabase.client';
import { WorkoutLog, SetLog } from '../models/workout-log.model';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class WorkoutService {
  private sb = supabase;
  private auth = inject(AuthService);
  private notifSvc = inject(NotificationService);

  /**
   * Finaliza el entrenamiento: marca el día como completado y notifica al coach.
   */
  async finishWorkout(
    routineId: string,
    dayId: string,
    dayLabel: string,
  ): Promise<void> {
    console.log('[WorkoutService] finishWorkout INICIO');
    const userId = this.auth.user()?.id;
    if (!userId) {
      console.warn('[WorkoutService] finishWorkout: No hay userId');
      return;
    }

    // 1. Marcar día como completado (Atómico)
    console.log('[WorkoutService] Marcando día como completado...');
    const wasInserted = await this.markDayCompleted(userId, routineId, dayId);

    if (!wasInserted) {
      console.warn('[WorkoutService] Carrera detectada: El día ya ha sido completado por otro dispositivo.');
      throw new Error('DAY_ALREADY_COMPLETED'); // Lanzamos para abortar notificaciones/XP
    }

    // 2. Obtener nombre del cliente Y coach_id en una sola query
    // ... resto del método sigue igual ...
    console.log('[WorkoutService] Obteniendo coach_id...');
    const { data: clientProfile } = await this.sb
      .from('profiles')
      .select('full_name, coach_id')
      .eq('id', userId)
      .single();

    if (!clientProfile?.coach_id) {
      console.warn(
        '[WorkoutService] finishWorkout: El cliente no tiene coach_id asignado',
      );
      return;
    }

    // 3. Crear notificación para el coach
    console.log(
      '[WorkoutService] Creando notificación para el coach:',
      clientProfile.coach_id,
    );
    await this.notifSvc.create(
      clientProfile.coach_id,
      'workout_completed',
      `💪 ${clientProfile.full_name ?? 'Tu cliente'} ha entrenado`,
      `Ha completado: ${dayLabel}`,
      {
        client_id: userId,
        routine_id: routineId,
        day_id: dayId,
      },
    );
    console.log('[WorkoutService] finishWorkout FIN');
  }

  /**
   * Guarda el log detallado de ejercicios y series de forma idempotente.
   * Genera UUIDs en cliente si faltan, sube workout_logs antes que set_logs
   * y propaga cualquier error para evitar pérdidas silenciosas.
   */
  async saveWorkoutLog(log: WorkoutLog): Promise<void> {
    console.log('Guardando workout log:', log);

    const workoutId = log.id || crypto.randomUUID();
    const loggedDateStr =
      log.loggedDate instanceof Date
        ? log.loggedDate.toISOString().split('T')[0]
        : typeof log.loggedDate === 'string'
          ? (log.loggedDate as string).split('T')[0]
          : new Date().toISOString().split('T')[0];

    const { error: wError } = await this.sb.from('workout_logs').upsert(
      {
        id: workoutId,
        client_id: log.clientId,
        assigned_routine_id: log.assignedRoutineId,
        day_id: log.dayId,
        logged_date: loggedDateStr,
        completed: log.completed,
        routine_name_snapshot: log.routineNameSnapshot ?? null,
        day_label_snapshot: log.dayLabelSnapshot ?? null,
        day_number_snapshot: log.dayNumberSnapshot ?? null,
      },
      { onConflict: 'id' },
    );

    if (wError) {
      console.error('[WorkoutService] workout_logs error:', wError.message);
      throw wError;
    }

    if (log.sets.length > 0) {
      const setsToUpsert = log.sets.map((s) => ({
        id: s.id || crypto.randomUUID(),
        workout_log_id: workoutId,
        exercise_id: s.exerciseId,
        catalog_exercise_id: s.catalogExerciseId ?? null,
        exercise_name: s.exerciseName,
        set_number: s.setNumber,
        weight_kg: s.weightKg,
        reps_done: s.repsDone,
        is_warmup: Boolean(s.isWarmup),
        actual_rpe: s.actualRpe ?? null,
        actual_rir: s.actualRir ?? null,
        substituted_from_catalog_id: s.substitutedFromCatalogId ?? null,
        prescribed_sets: s.prescribedSets ?? null,
        prescribed_reps: s.prescribedReps ?? null,
        prescribed_weight_kg: s.prescribedWeightKg ?? null,
        completed_at:
          s.completedAt instanceof Date
            ? s.completedAt.toISOString()
            : ((s.completedAt as any) ?? new Date().toISOString()),
        notes: s.notes || null,
      }));

      const { error: sError } = await this.sb
        .from('set_logs')
        .upsert(setsToUpsert, { onConflict: 'id' });

      if (sError) {
        console.error('[WorkoutService] set_logs error:', sError.message);
        console.error(
          '[WorkoutService] Primer set:',
          JSON.stringify(setsToUpsert[0]),
        );
        throw sError;
      }
    }
  }

  async updateSetLog(setId: string, weightKg: number, repsDone: number): Promise<void> {
    const { error } = await this.sb
      .from('set_logs')
      .update({ weight_kg: weightKg, reps_done: repsDone })
      .eq('id', setId);
      
    if (error) {
      console.error('[WorkoutService] updateSetLog error:', error.message);
      throw error;
    }
  }

  async deleteSetLog(setId: string): Promise<void> {
    const { error } = await this.sb
      .from('set_logs')
      .delete()
      .eq('id', setId);
      
    if (error) {
      console.error('[WorkoutService] deleteSetLog error:', error.message);
      throw error;
    }
  }

  async assignRoutineToClient(
    clientId: string,
    routineId: string,
    routineName: string,
  ): Promise<void> {
    const { error } = await this.sb.from('assigned_routines').insert({
      client_id: clientId,
      routine_id: routineId,
      start_date: new Date().toISOString().split('T')[0],
      status: 'active',
    });

    if (error) {
      console.error('[WorkoutService] assignRoutine:', error.message);
      return;
    }

    await this.notifSvc.create(
      clientId,
      'routine_assigned',
      '📋 Nueva rutina asignada',
      `Tu entrenador te ha asignado: ${routineName}`,
      { routine_id: routineId },
    );
  }

  async markDayCompleted(
    clientId: string,
    routineId: string,
    dayId: string,
  ): Promise<boolean> {
    const isUUID = (str: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        str,
      );
    if (!dayId || !isUUID(dayId)) return false;

    const { data, error } = await this.sb.from('completed_days').upsert(
      {
        client_id: clientId,
        routine_id: routineId,
        day_id: dayId,
        completed_at: new Date().toISOString(),
      },
      {
        onConflict: 'client_id,day_id',
        ignoreDuplicates: true,
      },
    ).select();

    if (error) {
      console.error(
        '[WorkoutService] Error en markDayCompleted:',
        error.message,
      );
      return false;
    }

    return (data && data.length > 0);
  }

  async getClientHistory(clientId: string): Promise<WorkoutLog[]> {
    const { data, error } = await this.sb
      .from('workout_logs')
      .select(`
        *,
        routine_days ( label, day_number ),
        assigned_routines ( routines ( name ) ),
        sets:set_logs(*)
      `)
      .eq('client_id', clientId)
      .order('logged_date', { ascending: false });

    if (error) throw error;

    return (data || []).map((w: any) => ({
      id: w.id,
      clientId: w.client_id,
      assignedRoutineId: w.assigned_routine_id,
      routineId: w.assigned_routine_id,
      dayId: w.day_id,
      loggedDate: new Date(w.logged_date),
      completed: w.completed,
      routineNameSnapshot: w.routine_name_snapshot ?? w.assigned_routines?.routines?.name ?? null,
      dayLabelSnapshot: w.day_label_snapshot ?? w.routine_days?.label ?? null,
      dayNumberSnapshot: w.day_number_snapshot ?? w.routine_days?.day_number ?? null,
      sets: (w.sets || []).map((s: any) => ({
        id: s.id,
        exerciseId: s.exercise_id,
        catalogExerciseId: s.catalog_exercise_id ?? null,
        exerciseName: s.exercise_name,
        setNumber: s.set_number,
        weightKg: Number(s.weight_kg ?? 0),
        repsDone: Number(s.reps_done ?? 0),
        completedAt: new Date(s.completed_at),
        notes: s.notes,
        isWarmup: Boolean(s.is_warmup),
        actualRpe: s.actual_rpe != null ? Number(s.actual_rpe) : null,
        actualRir: s.actual_rir != null ? Number(s.actual_rir) : null,
        substitutedFromCatalogId: s.substituted_from_catalog_id ?? null,
        prescribedSets: s.prescribed_sets ?? null,
        prescribedReps: s.prescribed_reps ?? null,
        prescribedWeightKg: s.prescribed_weight_kg != null ? Number(s.prescribed_weight_kg) : null,
      })),
    }));
  }

  async isDayCompleted(clientId: string, dayId: string, assignedStartDate?: string | Date): Promise<boolean> {
    let startDateStr: string | null = null;
    if (assignedStartDate) {
      startDateStr = typeof assignedStartDate === 'string'
        ? assignedStartDate
        : assignedStartDate.toISOString().split('T')[0];
    }

    // 1. Consulta en completed_days (con filtro de fecha si hay rutina activa actual)
    let query = this.sb
      .from('completed_days')
      .select('id, completed_at')
      .eq('client_id', clientId)
      .eq('day_id', dayId);

    if (startDateStr) {
      query = query.gte('completed_at', startDateStr);
    }

    const { data: completed } = await query.maybeSingle();
    if (completed) return true;

    // 2. Si no hay startDate específica, consultar RPC is_day_blocked
    if (!startDateStr) {
      const { data: isBlocked, error: rpcError } = await this.sb.rpc('is_day_blocked', {
        p_client_id: clientId,
        p_day_id: dayId
      });
      if (!rpcError && isBlocked) return true;
    }

    // 3. Fallback a workout_logs de hoy
    const today = new Date().toISOString().split('T')[0];
    const { data: logs } = await this.sb
      .from('workout_logs')
      .select('id')
      .eq('client_id', clientId)
      .eq('day_id', dayId)
      .eq('logged_date', today)
      .eq('completed', true)
      .maybeSingle();

    return !!logs;
  }
}
