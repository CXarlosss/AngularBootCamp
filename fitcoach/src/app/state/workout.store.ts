import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import { inject, computed } from '@angular/core';
import { WorkoutLog, SetLog, SubstitutedExerciseInfo } from '../core/models/workout-log.model';
import { exerciseGroupingKey, matchesExercise } from '../core/models/exercise-catalog.model';
import { WorkoutService } from '../core/services/workout.service';
import { v4 as uuid } from 'uuid';
import { AuthService } from '../core/auth/auth.service';
import { WorkoutEventsService } from '../core/services/workout-events.service';
import { RankService } from '../core/services/rank.service';
import { WorkoutBlockedError } from '../core/models/errors.model';
import { SyncQueueService } from '../core/services/sync-queue.service';
import { ToastService } from '../shared/services/toast/toast.service';

interface WorkoutState {
  activeLog: WorkoutLog | null;   // el entrenamiento en curso
  history: WorkoutLog[];
  loading: boolean;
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
    rankSvc = inject(RankService),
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

    // Registrar una serie
    async logSet(set: Omit<SetLog, 'id'>): Promise<void> {
      const log = store.activeLog();
      if (!log) {
        console.warn('[WorkoutStore] No hay sesión activa para registrar la serie');
        return;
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
      const newSet: SetLog = { ...set, id: uuid(), notes: exerciseNote || undefined };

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

    removeSet(setId: string): void {
      console.log('[WorkoutStore] Intentando eliminar serie ID:', setId);
      const log = store.activeLog();
      if (!log) return;
      
      const updated = {
        ...log,
        sets: log.sets.filter(s => s.id !== setId),
      };
      
      console.log('[WorkoutStore] Serie eliminada. Quedan:', updated.sets.length);
      patchState(store, { activeLog: updated });
      localStorage.setItem('active_workout', JSON.stringify(updated));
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

    // Guardar en Supabase y limpiar el estado activo de forma offline-friendly
    async completeWorkout(dayLabel: string): Promise<void> {
      console.log('[WorkoutStore] completeWorkout INICIO (Offline-friendly)');
      const log = store.activeLog();
      const profile = auth.profile();
      if (!log || !profile) {
        console.warn('[WorkoutStore] completeWorkout ABORTADO: No hay log activo o perfil');
        return;
      }

      patchState(store, { loading: true });
      const completed: WorkoutLog = { ...log, completed: true };

      // 1. Calcular el XP de forma local e inmediata (excluyendo series de calentamiento)
      const workingSets = log.sets.filter(s => !s.isWarmup);
      const daysXp = 10;
      const setsXp = workingSets.length;
      let progressXp = 0;

      const exerciseWeights = new Map<string, { weight: number; sample: SetLog }>();
      workingSets.forEach(s => {
        const key = exerciseGroupingKey(s.catalogExerciseId, s.exerciseName, s.exerciseId);
        const cur = exerciseWeights.get(key);
        const w = s.weightKg ?? 0;
        if (!cur || w > cur.weight) {
          exerciseWeights.set(key, { weight: w, sample: s });
        }
      });

      exerciseWeights.forEach(({ weight, sample }, exKey) => {
        let lastSets: SetLog[] = [];
        for (const h of store.history()) {
          if (h.id === log.id) continue;
          const found = h.sets.filter(s =>
            !s.isWarmup &&
            matchesExercise(s, {
              exerciseId: sample.exerciseId,
              catalogExerciseId: sample.catalogExerciseId,
              exerciseName: sample.exerciseName,
            })
          );
          if (found.length > 0) {
            lastSets = found;
            break;
          }
        }
        
        if (lastSets.length > 0) {
          const lastMaxWeight = Math.max(...lastSets.map(s => s.weightKg ?? 0));
          if (weight > lastMaxWeight) {
            const improvement = weight - lastMaxWeight;
            progressXp += Math.floor(improvement * 50);
            console.log(`[RANK] Mejora local en ${exKey} (${sample.exerciseName}): +${improvement}kg = +${improvement * 50}XP`);
          }
        }
      });

      // 2. Actualizar el rango localmente en memoria de inmediato para dar feedback al atleta
      const curRank = rankSvc.athleteRank();
      if (curRank) {
        const totalXpToAdd = daysXp + setsXp + progressXp;
        const newTotal = curRank.xpTotal + totalXpToAdd;
        const prevFull = rankSvc.calcFullRank(curRank.xpTotal);
        const newFull = rankSvc.calcFullRank(newTotal);
        const newLevel = newFull.rank.level;
        
        const didLevelUp = newFull.rank.level > prevFull.rank.level;
        const didDivUp =
          !didLevelUp &&
          newFull.division !== null &&
          prevFull.division !== null &&
          newFull.division > prevFull.division;

        rankSvc.athleteRank.set({
          xpTotal: newTotal,
          rankLevel: newLevel,
          rankDivision: newFull.division,
          rankId: newFull.rank.id,
          daysXp: curRank.daysXp + daysXp,
          setsXp: curRank.setsXp + setsXp,
          progressXp: curRank.progressXp + progressXp
        });

        if (didLevelUp || didDivUp) {
          const label = rankSvc.formatRankLabel(newFull);
          rankSvc.rankedUp.set(label);
          setTimeout(() => rankSvc.rankedUp.set(null), 4000);
        }
      }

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
        xp: {
          daysXp,
          setsXp,
          progressXp
        }
      };

      // 4. Encolar la sesión de entrenamiento completa
      try {
        console.log('[WorkoutStore] Encolando sesión de entrenamiento en la sync queue...');
        await syncQueue.enqueue('workout_session', payload);
      } catch (e) {
        console.error('[WorkoutStore] Error encolando la sesión de entrenamiento:', e);
      }

      // 5. Emitir evento para notificar al coach por chat (solo series efectivas)
      if (profile.coachId) {
        const volume = workingSets
          .reduce((s, set) => s + (set.weightKg ?? 0) * (set.repsDone ?? 0), 0);
        events.emit({
          clientId:    profile.id,
          coachId:     profile.coachId,
          clientName:  profile.fullName,
          totalSets:   workingSets.length,
          totalVolume: volume,
        });
      }

      console.log('[WorkoutStore] completeWorkout FIN (Encolado y guardado en local)');
      patchState(store, {
        activeLog: null,
        history: [completed, ...store.history()],
        loading: false,
      });
      localStorage.removeItem('active_workout');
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
