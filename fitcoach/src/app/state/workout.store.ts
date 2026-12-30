import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import { inject, computed } from '@angular/core';
import { WorkoutLog, SetLog, SubstitutedExerciseInfo } from '../core/models/workout-log.model';
import { exerciseGroupingKey, matchesExercise } from '../core/models/exercise-catalog.model';
import { WorkoutService } from '../core/services/workout.service';
import { v4 as uuid } from 'uuid';
import { AuthService } from '../core/auth/auth.service';
import { WorkoutEventsService } from '../core/services/workout-events.service';
import { WorkoutBlockedError } from '../core/models/errors.model';
import { SyncQueueService } from '../core/services/sync-queue.service';
import { ToastService } from '../shared/services/toast/toast.service';

interface WorkoutState {
  activeLog: WorkoutLog | null;   // el entrenamiento en curso
  history: WorkoutLog[];
  loading: boolean;
}

export interface WorkoutRecordHit {
  exerciseName: string;
  weightKg: number;
  previousMaxKg: number;
  deltaKg: number;
}

export interface CompletedWorkoutSummary {
  workoutId: string;
  dayLabel: string;
  workingSetsCount: number;
  warmupSetsCount: number;
  totalVolumeKg: number;
  exercisesCompleted: number;
  records: WorkoutRecordHit[];
  xpStatus: 'pending' | 'syncing' | 'confirmed';
  awardedXp: number | null;
}

export const WorkoutStore = signalStore(
  { providedIn: 'root' },
  withState<WorkoutState>({ activeLog: null, history: [], loading: false }),

  withComputed(({ activeLog }) => ({
    totalSetsLogged: computed(() =>
      (activeLog()?.sets ?? []).filter(s => !s.isWarmup).length
    ),
    completionPercent: computed(() => {
      const log = activeLog();
      if (!log) return 0;
      // Se calcula contra el total de series esperadas de la rutina
      return 0; // se completa en la fase 2 con el join de rutina
    }),
  })),

  withMethods((
    store,
    svc = inject(WorkoutService),
    auth = inject(AuthService),
    events = inject(WorkoutEventsService),
    syncQueue = inject(SyncQueueService),
    toastSvc = inject(ToastService)
  ) => ({

    async startWorkout(
      assignedRoutineId: string,
      routineId: string,
      clientId: string,
      dayId: string,
      assignedStartDate?: string | Date,
      snapshot?: { routineName?: string | null; dayLabel?: string | null; dayNumber?: number | null }
    ): Promise<void> {
      // 1. Verificación de seguridad: ¿Ya se marcó este día como completado en la BD o en memoria?
      // Esto evita que al refrescar o volver atrás se reabra un día terminado.
      const localDone = store.history().some(h => h.dayId === dayId && h.assignedRoutineId === assignedRoutineId && h.completed);
      const isDone = localDone || await svc.isDayCompleted(clientId, dayId, assignedStartDate);
      if (isDone) {
        console.log('[WorkoutStore] El día ya está completado. Limpiando sesión...');
        localStorage.removeItem('active_workout');
        patchState(store, { activeLog: null });
        return;
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const saved = localStorage.getItem('active_workout');
      
      if (saved) {
        try {
          const log = JSON.parse(saved) as WorkoutLog;
          const logDateStr = new Date(log.loggedDate).toISOString().split('T')[0];

          // Recuperar solo si es el mismo cliente, mismo día y mismo día calendario
          if (log.dayId === dayId && log.clientId === clientId && logDateStr === todayStr && !log.completed) {
            console.log('[WorkoutStore] Recuperando sesión activa de hoy');
            patchState(store, {
              activeLog: {
                ...log,
                loggedDate: new Date(log.loggedDate),
                substitutedExercises: log.substitutedExercises ?? {},
                routineNameSnapshot: log.routineNameSnapshot ?? snapshot?.routineName ?? null,
                dayLabelSnapshot: log.dayLabelSnapshot ?? snapshot?.dayLabel ?? null,
                dayNumberSnapshot: log.dayNumberSnapshot ?? snapshot?.dayNumber ?? null,
              }
            });
            return;
          } else {
            console.log('[WorkoutStore] Descartando sesión antigua o de otro día');
            localStorage.removeItem('active_workout');
          }
        } catch (e) {
          console.error('[WorkoutStore] Error al validar sesión guardada', e);
          localStorage.removeItem('active_workout');
        }
      }

      // Si llegamos aquí, iniciamos una nueva sesión (solo si no estaba completada)
      console.log('[WorkoutStore] Iniciando nueva sesión de entrenamiento');
      const log: WorkoutLog = {
        id: uuid(),
        clientId,
        assignedRoutineId,
        routineId,
        dayId,
        loggedDate: new Date(),
        completed: false,
        sets: [],
        exerciseNotes: {},
        substitutedExercises: {},
        routineNameSnapshot: snapshot?.routineName ?? null,
        dayLabelSnapshot: snapshot?.dayLabel ?? null,
        dayNumberSnapshot: snapshot?.dayNumber ?? null,
      };
      patchState(store, { activeLog: log });
      localStorage.setItem('active_workout', JSON.stringify(log));
    },

    // Registrar una serie y devolver el SetLog creado (con su ID único para «Deshacer» sin duplicados)
    async logSet(set: Omit<SetLog, 'id'>): Promise<SetLog | null> {
      const log = store.activeLog();
      if (!log) {
        console.warn('[WorkoutStore] No hay sesión activa para registrar la serie');
        return null;
      }

      // CAPA 2: Verificación atómica antes de guardar
      const isBlocked = await svc.isDayCompleted(log.clientId, log.dayId);
      if (isBlocked) {
        console.warn('[WorkoutStore] El día se ha cerrado externamente. Abortando registro.');
        // ✅ AHORA: Solo lanzamos el error. El componente gestiona la limpieza de UI/Session.
        throw new WorkoutBlockedError();
      }

      // Copiar cualquier comentario pre-existente en la nueva serie
      const exerciseNote = log.exerciseNotes?.[set.exerciseId];
      const newSet: SetLog = { ...set, id: uuid(), notes: set.notes || exerciseNote || undefined };

      // Limpiar notas en series anteriores del mismo ejercicio
      const updatedSets = log.sets.map(s => {
        if (s.exerciseId === set.exerciseId) {
          return { ...s, notes: undefined };
        }
        return s;
      });

      const updated = { ...log, sets: [...updatedSets, newSet] };
      console.log('[WorkoutStore] Serie registrada. Total series:', updated.sets.length, updated);
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
      return newSet;
    },

    // Corregir el peso de una serie ya registrada
    updateSet(setId: string, weightKg: number, repsDone: number): void {
      const log = store.activeLog();
      if (!log) return;
      const updated = {
        ...log,
        sets: log.sets.map(s =>
          s.id === setId ? { ...s, weightKg, repsDone } : s
        ),
      };
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
    },

    removeSet(setId: string): { removed: SetLog; index: number } | null {
      console.log('[WorkoutStore] Intentando eliminar serie ID:', setId);
      const log = store.activeLog();
      if (!log) return null;

      const index = log.sets.findIndex(s => s.id === setId);
      if (index === -1) return null;
      const removed = log.sets[index];

      const updated = {
        ...log,
        sets: log.sets.filter(s => s.id !== setId),
      };
      
      console.log('[WorkoutStore] Serie eliminada. Quedan:', updated.sets.length);
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
      return { removed, index };
    },

    /**
     * Restaura exactamente una serie eliminada conservando su ID original (idempotente, sin duplicados).
     */
    restoreSet(set: SetLog, index?: number): boolean {
      const log = store.activeLog();
      if (!log) return false;
      if (log.sets.some(s => s.id === set.id)) {
        return false;
      }

      const nextSets = [...log.sets];
      const insertAt =
        typeof index === 'number' && index >= 0 && index <= nextSets.length
          ? index
          : nextSets.length;
      nextSets.splice(insertAt, 0, { ...set });

      const updated = { ...log, sets: nextSets };
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
      return true;
    },

    updateExerciseNote(exerciseId: string, notes: string): void {
      const log = store.activeLog();
      if (!log) return;

      const exerciseNotes = { ...log.exerciseNotes, [exerciseId]: notes };

      const exerciseSets = log.sets.filter(s => s.exerciseId === exerciseId);
      let updatedSets = [...log.sets];

      if (exerciseSets.length > 0) {
        const lastSetId = exerciseSets[exerciseSets.length - 1].id;
        updatedSets = log.sets.map(s => {
          if (s.id === lastSetId) {
            return { ...s, notes: notes || undefined };
          }
          // Limpiar nota en series previas de este ejercicio para evitar duplicidades
          if (s.exerciseId === exerciseId && s.id !== lastSetId) {
            return { ...s, notes: undefined };
          }
          return s;
        });
      }

      const updated = { ...log, sets: updatedSets, exerciseNotes };
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
    },

    /**
     * Sustituye un ejercicio solo para la sesión actual (workout_log en curso).
     * Nunca muta routine_exercises ni assigned_exercise_overrides.
     */
    substituteExercise(exerciseId: string, sub: SubstitutedExerciseInfo | null): void {
      const log = store.activeLog();
      if (!log) return;

      const nextSubs: Record<string, SubstitutedExerciseInfo> = {
        ...(log.substitutedExercises ?? {}),
      };

      if (sub) {
        nextSubs[exerciseId] = sub;
      } else {
        delete nextSubs[exerciseId];
      }

      const updated: WorkoutLog = {
        ...log,
        substitutedExercises: nextSubs,
      };
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
    },

    // --- MÉTODOS PARA RUTINAS COMPLETADAS (HISTORIAL) ---

    async editCompletedSet(workoutId: string, setId: string, weightKg: number, repsDone: number): Promise<void> {
      // 1. Estado Optimista
      const currentHistory = store.history();
      
      const newHistory = currentHistory.map(log => {
        if (log.id === workoutId) {
          return {
            ...log,
            sets: log.sets.map(s => s.id === setId ? { ...s, weightKg, repsDone } : s)
          };
        }
        return log;
      });

      patchState(store, { history: newHistory });

      // 2. Llamada a backend
      try {
        await svc.updateSetLog(setId, weightKg, repsDone);
      } catch (err) {
        // Revertir
        patchState(store, { history: currentHistory });
        toastSvc.error('Error', 'No se pudo actualizar el set, intenta de nuevo.');
      }
    },

    async deleteCompletedSet(workoutId: string, setId: string): Promise<void> {
      // 1. Estado Optimista
      const currentHistory = store.history();
      
      const newHistory = currentHistory.map(log => {
        if (log.id === workoutId) {
          return {
            ...log,
            sets: log.sets.filter(s => s.id !== setId)
          };
        }
        return log;
      });

      patchState(store, { history: newHistory });

      // 2. Llamada a backend
      try {
        await svc.deleteSetLog(setId);
      } catch (err) {
        // Revertir
        patchState(store, { history: currentHistory });
        toastSvc.error('Error', 'No se pudo borrar el set, intenta de nuevo.');
      }
    },

    // Guardar en Supabase y limpiar el estado activo de forma offline-friendly.
    // NUNCA inventa XP local sin confirmación del servidor (la XP real llega de award_workout_xp).
    async completeWorkout(dayLabel: string): Promise<CompletedWorkoutSummary | null> {
      console.log('[WorkoutStore] completeWorkout INICIO (Offline-friendly)');
      const log = store.activeLog();
      const profile = auth.profile();
      if (!log || !profile) {
        console.warn('[WorkoutStore] completeWorkout ABORTADO: No hay log activo o perfil');
        return null;
      }

      patchState(store, { loading: true });
      const completed: WorkoutLog = { ...log, completed: true };

      // 1. Métricas reales de la sesión (excluyendo series de calentamiento y filas ficticias de solo nota)
      const allWorking = log.sets.filter(s => !s.isWarmup && ((s.weightKg ?? 0) > 0 || (s.repsDone ?? 0) > 0));
      const warmupSetsCount = log.sets.filter(s => Boolean(s.isWarmup)).length;
      const totalVolumeKg = allWorking.reduce(
        (sum, set) => sum + (set.weightKg ?? 0) * (set.repsDone ?? 0),
        0
      );

      // 2. Detectar récords personales reales frente al historial previo
      const exerciseWeights = new Map<string, { weight: number; sample: SetLog }>();
      allWorking.forEach(s => {
        const key = exerciseGroupingKey(s.catalogExerciseId, s.exerciseName, s.exerciseId);
        const cur = exerciseWeights.get(key);
        const w = s.weightKg ?? 0;
        if (!cur || w > cur.weight) {
          exerciseWeights.set(key, { weight: w, sample: s });
        }
      });

      const records: WorkoutRecordHit[] = [];
      exerciseWeights.forEach(({ weight, sample }) => {
        if (weight <= 0) return;
        let historicalMax = 0;
        for (const h of store.history()) {
          if (h.id === log.id) continue;
          const found = h.sets.filter(s =>
            !s.isWarmup &&
            (s.weightKg ?? 0) > 0 &&
            matchesExercise(s, {
              exerciseId: sample.exerciseId,
              catalogExerciseId: sample.catalogExerciseId,
              exerciseName: sample.exerciseName,
            })
          );
          for (const prevSet of found) {
            if ((prevSet.weightKg ?? 0) > historicalMax) {
              historicalMax = prevSet.weightKg ?? 0;
            }
          }
        }

        if (historicalMax > 0 && weight > historicalMax) {
          records.push({
            exerciseName: sample.exerciseName,
            weightKg: weight,
            previousMaxKg: historicalMax,
            deltaKg: Math.round((weight - historicalMax) * 10) / 10,
          });
        }
      });

      // 3. Crear el payload robusto para la cola de sincronización offline-first (con snapshots congelados)
      const payload = {
        workout: {
          id: log.id,
          client_id: log.clientId,
          assigned_routine_id: log.assignedRoutineId,
          routine_id: log.routineId,
          day_id: log.dayId,
          logged_date: log.loggedDate instanceof Date 
            ? log.loggedDate.toISOString() 
            : (log.loggedDate as any),
          completed: true,
          routine_name_snapshot: log.routineNameSnapshot ?? null,
          day_label_snapshot: log.dayLabelSnapshot ?? (dayLabel || null),
          day_number_snapshot: log.dayNumberSnapshot ?? null,
        },
        label: dayLabel,
        sets: log.sets.map(s => ({
          id: s.id,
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
          notes: s.notes || null,
          prescribed_sets: s.prescribedSets ?? null,
          prescribed_reps: s.prescribedReps ?? null,
          prescribed_weight_kg: s.prescribedWeightKg ?? null,
          completed_at: s.completedAt instanceof Date 
            ? s.completedAt.toISOString() 
            : (s.completedAt as any) || new Date().toISOString()
        })),
      };

      // 4. Encolar la sesión de entrenamiento completa (el servidor calcula XP de forma idempotente)
      const isOnline =
        typeof syncQueue.isOnline === 'function'
          ? syncQueue.isOnline()
          : typeof navigator === 'undefined'
            ? true
            : navigator.onLine !== false;

      let enqueuedOk = false;
      try {
        console.log('[WorkoutStore] Encolando sesión de entrenamiento en la sync queue...');
        await syncQueue.enqueue('workout_session', payload);
        enqueuedOk = true;
      } catch (e) {
        console.error('[WorkoutStore] Error encolando la sesión de entrenamiento:', e);
      }

      // 5. Emitir evento para notificar al coach por chat (solo series efectivas)
      if (profile.coachId) {
        events.emit({
          clientId:    profile.id,
          coachId:     profile.coachId,
          clientName:  profile.fullName,
          totalSets:   allWorking.length,
          totalVolume: totalVolumeKg,
        });
      }

      console.log('[WorkoutStore] completeWorkout FIN (Encolado y guardado en local)');
      patchState(store, {
        activeLog: null,
        history: [completed, ...store.history()],
        loading: false,
      });
      localStorage.removeItem('active_workout');

      // Comprobar si award_workout_xp ya respondió de inmediato durante enqueue
      const lastAward =
        typeof syncQueue.lastWorkoutXpAward === 'function'
          ? syncQueue.lastWorkoutXpAward()
          : null;
      const confirmedImmediately = Boolean(lastAward && lastAward.workoutLogId === log.id);

      return {
        workoutId: log.id,
        dayLabel,
        workingSetsCount: allWorking.length,
        warmupSetsCount,
        totalVolumeKg,
        exercisesCompleted: exerciseWeights.size,
        records,
        xpStatus: confirmedImmediately
          ? 'confirmed'
          : isOnline && enqueuedOk
            ? 'syncing'
            : 'pending',
        awardedXp: confirmedImmediately ? lastAward!.awardedXp : null,
      };
    },

    async loadHistory(clientId: string): Promise<void> {
      patchState(store, { loading: true });
      const history = await svc.getClientHistory(clientId);
      patchState(store, { history, loading: false });
    },

    async isDayCompleted(clientId: string, dayId: string, assignedRoutineId?: string, assignedStartDate?: string | Date): Promise<boolean> {
      const localDone = store.history().some(h => 
        h.dayId === dayId && 
        h.clientId === clientId && 
        h.completed &&
        (!assignedRoutineId || h.assignedRoutineId === assignedRoutineId)
      );
      if (localDone) return true;

      return await svc.isDayCompleted(clientId, dayId, assignedStartDate);
    },

    // Obtener el último peso efectivo registrado para este ejercicio en el historial
    getLastPerformance(
      exerciseId: string,
      exerciseName?: string,
      catalogExerciseId?: string | null
    ): SetLog | null {
      const target = { exerciseId, exerciseName, catalogExerciseId };
      // 1. Mirar en la sesión activa primero (por si ya hizo una serie efectiva antes)
      const activeSets = store.activeLog()?.sets ?? [];
      const lastActive = activeSets.filter(s =>
        !s.isWarmup && (s.weightKg > 0 || s.repsDone > 0) && matchesExercise(s, target)
      ).slice(-1)[0];
      if (lastActive) return lastActive;

      // 2. Si no, mirar en el historial
      for (const log of store.history()) {
        const set = log.sets.find(s =>
          !s.isWarmup && (s.weightKg > 0 || s.repsDone > 0) && matchesExercise(s, target)
        );
        if (set) return set;
      }
      return null;
    },

    clearActiveLog(): void {
      patchState(store, { activeLog: null });
    },

    allLogsForExercise(
      exerciseId: string,
      exerciseName?: string,
      catalogExerciseId?: string | null,
      excludeWarmups = true
    ): { date: Date, sets: SetLog[] }[] {
      const target = { exerciseId, exerciseName, catalogExerciseId };
      const results: { date: Date, sets: SetLog[] }[] = [];
      
      // Include active workout
      const active = store.activeLog();
      if (active) {
         const activeSets = active.sets.filter(s =>
           (!excludeWarmups || !s.isWarmup) && matchesExercise(s, target)
         );
         if (activeSets.length > 0) {
            results.push({ date: active.loggedDate instanceof Date ? active.loggedDate : new Date(active.loggedDate), sets: activeSets });
         }
      }

      // Include history
      for (const log of store.history()) {
        const found = log.sets.filter(s =>
          (!excludeWarmups || !s.isWarmup) && matchesExercise(s, target)
        );
        if (found.length > 0) {
          results.push({
             date: log.loggedDate instanceof Date ? log.loggedDate : new Date(log.loggedDate),
             sets: found
          });
        }
      }
      
      return results.sort((a, b) => b.date.getTime() - a.date.getTime());
    }
  }))
);
