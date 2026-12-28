import { Injectable, inject } from '@angular/core';
import { WorkoutStore } from '../../state/workout.store';
import { SetLog } from '../models/workout-log.model';
import { matchesExercise } from '../models/exercise-catalog.model';

export interface WeeklyStats {
  weekLabel: string;
  maxWeight: number;
  totalVolume: number;
  bestSet: SetLog | null;
  date: Date;
  sets: SetLog[];
}

export interface ExerciseHistoryContext {
  thisWeek: WeeklyStats | null;
  lastWeek: WeeklyStats | null;
  pr: { weight: number, reps: number, date: Date } | null;
  sparklineData: number[];
  progressionKg: number;
}

@Injectable({ providedIn: 'root' })
export class ExerciseHistoryService {
  private workoutStore = inject(WorkoutStore);

  getExerciseHistory(
    exerciseId: string,
    exerciseName?: string,
    catalogExerciseId?: string | null
  ): ExerciseHistoryContext {
    const rawLogs = this.workoutStore.allLogsForExercise(exerciseId, exerciseName, catalogExerciseId);
    if (!rawLogs || rawLogs.length === 0) {
      return {
        thisWeek: null,
        lastWeek: null,
        pr: null,
        sparklineData: [],
        progressionKg: 0
      };
    }

    // Sort logs descending by date
    const sortedLogs = [...rawLogs].sort((a, b) => b.date.getTime() - a.date.getTime());

    let prWeight = 0;
    let prReps = 0;
    let prDate = new Date();
    
    // Group by week (roughly by workout session for simplicity or actual ISO week)
    // Filter out dummy/empty sessions (like feedback-only sets with 0kg)
    const sessions = sortedLogs
      .map(log => {
        // Filtrar series efectivas reales (ignorar calentamientos y series ficticias de notas con 0kg/0 reps)
        const realSets = log.sets.filter(
          s => !s.isWarmup && ((s.weightKg ?? 0) > 0 || (s.repsDone ?? 0) > 0)
        );
        if (realSets.length === 0) return null;

        const maxWeight = Math.max(...realSets.map(s => s.weightKg || 0));
        const totalVolume = realSets.reduce((acc, s) => acc + ((s.weightKg || 0) * (s.repsDone || 0)), 0);
        
        const bestSet = realSets.reduce((best, current) => {
          if (!best) return current;
          if ((current.weightKg || 0) > (best.weightKg || 0)) return current;
          if ((current.weightKg || 0) === (best.weightKg || 0) && (current.repsDone || 0) > (best.repsDone || 0)) return current;
          return best;
        }, null as SetLog | null);

        return {
          weekLabel: log.date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
          maxWeight,
          totalVolume,
          bestSet,
          date: log.date,
          sets: realSets
        };
      })
      .filter((s): s is WeeklyStats => s !== null);

    // Calculate PR over all history
    sessions.forEach(session => {
      if (session.bestSet && session.bestSet.weightKg >= prWeight) {
        if (session.bestSet.weightKg > prWeight || session.bestSet.repsDone > prReps) {
           prWeight = session.bestSet.weightKg;
           prReps = session.bestSet.repsDone;
           prDate = session.date;
        }
      }
    });

    const activeLog = this.workoutStore.activeLog();
    const activeSets = activeLog?.sets.filter(s =>
      !s.isWarmup && matchesExercise(s, { exerciseId, exerciseName, catalogExerciseId })
    ) || [];

    let thisWeek: WeeklyStats | null = null;
    let lastWeek: WeeklyStats | null = null;

    if (activeSets.length > 0) {
      // Si el usuario ya está registrando series en la sesión de hoy:
      // sessions[0] es la sesión activa de hoy (thisWeek), y sessions[1] es la sesión anterior histórica (lastWeek)
      thisWeek = sessions.length > 0 ? sessions[0] : null;
      lastWeek = sessions.length > 1 ? sessions[1] : null;
    } else {
      // Si el usuario aún no ha registrado series hoy:
      // sessions[0] es su última sesión realizada histórica.
      // Debe mostrarse como "Anterior" (lastWeek) para que el atleta vea qué hizo la última vez mientras entrena hoy.
      thisWeek = null;
      lastWeek = sessions.length > 0 ? sessions[0] : null;
    }
    
    // Last 4 sessions max weights for sparkline
    const sparklineData = sessions.slice(0, 4).map(s => s.maxWeight).reverse();

    const progressionKg = (thisWeek && lastWeek) 
      ? (thisWeek.maxWeight - lastWeek.maxWeight) 
      : 0;

    return {
      thisWeek,
      lastWeek,
      pr: prWeight > 0 ? { weight: prWeight, reps: prReps, date: prDate } : null,
      sparklineData,
      progressionKg
    };
  }
}
