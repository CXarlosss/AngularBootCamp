import { Injectable, inject } from '@angular/core';
import { WorkoutStore } from '../../state/workout.store';
import { SetLog } from '../models/workout-log.model';
import { matchesExercise } from '../models/exercise-catalog.model';

export interface WeightSuggestion {
  progressionType: 'increase_weight' | 'increase_reps' | 'maintain' | 'deload';
  confidence: 'high' | 'medium' | 'low';
  lastWeekBest: { weight: number; reps: number } | null;
  deltaFromLastWeek: number;
  suggestedWeight: number;
  suggestedReps: number;
  reasoning: string;
  oneRM: number;
  oneRMFormula: string;
  prPercent: number;
  personalRecord: { weight: number; date: string } | null;
}

export interface PRPrediction {
  confidence: number;
  currentPR: number;
  predictedPR: number;
  weeksToPR: number;
  predictedDate: string;
  trendLine: { week: number; weight: number }[];
  regressionData: { slope: number; r2: number };
}

@Injectable({ providedIn: 'root' })
export class WeightSuggestionService {
  private workoutStore = inject(WorkoutStore);

  getSuggestion(
    exerciseId: string,
    targetRepsInput: number | string = 8,
    exerciseName?: string,
    catalogExerciseId?: string | null
  ): WeightSuggestion | null {
    const rawLogs = this.workoutStore.allLogsForExercise(exerciseId, exerciseName, catalogExerciseId);
    if (!rawLogs || rawLogs.length < 1) return null; // Need at least last week

    const sortedLogs = [...rawLogs].sort((a, b) => b.date.getTime() - a.date.getTime());
    
    // Filtrar solo sesiones con series efectivas (excluye calentamientos)
    const validLogs = sortedLogs
      .map(log => ({ ...log, sets: (log.sets ?? []).filter(s => !s.isWarmup) }))
      .filter(log => log.sets.length > 0);
    if (validLogs.length === 0) return null;

    const activeLog = this.workoutStore.activeLog();
    const activeSets = activeLog?.sets.filter(s =>
      !s.isWarmup && matchesExercise(s, { exerciseId, exerciseName, catalogExerciseId })
    ) || [];

    // Si hay una sesión activa con series en curso hoy, la última sesión histórica es la previa
    const pastLogs = activeSets.length > 0
      ? validLogs.filter(log => log.date.getTime() !== activeLog?.loggedDate.getTime())
      : validLogs;

    if (pastLogs.length === 0) return null;
    const lastSession = pastLogs[0];
    
    const bestLastWeek = lastSession.sets.reduce((best, current) => {
      if (!best) return current;
      if ((current.weightKg || 0) > (best.weightKg || 0)) return current;
      if ((current.weightKg || 0) === (best.weightKg || 0) && (current.repsDone || 0) > (best.repsDone || 0)) return current;
      return best;
    }, null as SetLog | null);

    if (!bestLastWeek || !bestLastWeek.weightKg || !bestLastWeek.repsDone) return null;

    const lwWeight = Number(bestLastWeek.weightKg) || 0;
    const lwReps = Number(bestLastWeek.repsDone) || 0;
    if (lwWeight <= 0 || lwReps <= 0) return null;

    const targetReps = typeof targetRepsInput === 'string'
      ? (parseInt(targetRepsInput, 10) || 8)
      : (Number(targetRepsInput) || 8);

    // 1RM Calculation
    const brzycki = lwWeight / (1.0278 - 0.0278 * lwReps);
    const epley = lwWeight * (1 + lwReps / 30);
    const oneRM = Math.round((brzycki + epley) / 2);

    // Calculate overall PR
    let prWeight = 0;
    let prDate = new Date();
    validLogs.forEach(log => {
      log.sets.forEach(s => {
        if (s.weightKg && s.weightKg > prWeight) {
          prWeight = s.weightKg;
          prDate = log.date;
        }
      });
    });

    // Suggestion logic
    let suggestedWeight = lwWeight;
    let suggestedReps = lwReps;
    let progressionType: WeightSuggestion['progressionType'] = 'maintain';
    let reasoning = '';
    let delta = 0;

    if (lwReps >= targetReps + 2) {
      suggestedWeight += 2.5;
      suggestedReps = targetReps;
      progressionType = 'increase_weight';
      reasoning = `Completaste ${lwReps - targetReps} reps de sobra la semana pasada. ¡Toca subir peso!`;
      delta = 2.5;
    } else if (lwReps >= targetReps) {
      suggestedReps += 1;
      progressionType = 'increase_reps';
      reasoning = `Cumpliste el objetivo. Intenta sacar 1 rep más con el mismo peso.`;
      delta = 0;
    } else if (lwReps >= targetReps - 2) {
      progressionType = 'maintain';
      reasoning = `Estuviste cerca. Mantén el peso e intenta llegar a ${targetReps} reps.`;
      delta = 0;
    } else {
      suggestedWeight = Math.max(0, suggestedWeight - 2.5);
      progressionType = 'deload';
      reasoning = `Faltaron algunas reps. Bajamos un poco el peso para asegurar la técnica.`;
      delta = -2.5;
    }

    const prPercent = prWeight > 0 ? Math.round((suggestedWeight / prWeight) * 100) : 100;

    return {
      progressionType,
      confidence: validLogs.length > 3 ? 'high' : (validLogs.length > 1 ? 'medium' : 'low'),
      lastWeekBest: { weight: lwWeight, reps: lwReps },
      deltaFromLastWeek: delta,
      suggestedWeight,
      suggestedReps,
      reasoning,
      oneRM: isFinite(oneRM) ? oneRM : lwWeight,
      oneRMFormula: 'Brzycki + Epley (Promedio)',
      prPercent,
      personalRecord: prWeight > 0 ? { weight: prWeight, date: prDate.toISOString() } : null
    };
  }

  predictPR(
    exerciseId: string,
    exerciseName?: string,
    catalogExerciseId?: string | null
  ): PRPrediction | null {
    const rawLogs = this.workoutStore.allLogsForExercise(exerciseId, exerciseName, catalogExerciseId);
    if (!rawLogs) return null;

    const validLogs = rawLogs
      .map(log => ({ ...log, sets: (log.sets ?? []).filter(s => !s.isWarmup) }))
      .filter(log => log.sets.length > 0)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    
    if (validLogs.length < 3) return null; // Need at least 3 data points for regression

    // Map to weeks and max weights
    const startDate = validLogs[0].date.getTime();
    
    const weeklyData = new Map<number, number>();
    
    validLogs.forEach(log => {
      const week = Math.floor((log.date.getTime() - startDate) / (7 * 24 * 60 * 60 * 1000));
      const maxWeight = Math.max(...log.sets.map(s => s.weightKg || 0));
      if (maxWeight > 0 && (!weeklyData.has(week) || maxWeight > weeklyData.get(week)!)) {
        weeklyData.set(week, maxWeight);
      }
    });

    const trendLine: { week: number; weight: number }[] = Array.from(weeklyData.entries())
                                                               .map(([week, weight]) => ({ week, weight }))
                                                               .sort((a, b) => a.week - b.week);

    if (trendLine.length < 3) return null;

    // Linear Regression y = mx + b
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    const n = trendLine.length;

    trendLine.forEach(point => {
      sumX += point.week;
      sumY += point.weight;
      sumXY += point.week * point.weight;
      sumXX += point.week * point.week;
    });

    const denom = (n * sumXX - sumX * sumX);
    if (!denom || isNaN(denom) || denom === 0) return null;

    const m = (n * sumXY - sumX * sumY) / denom;
    if (!isFinite(m) || isNaN(m) || m <= 0) return null;

    const b = (sumY - m * sumX) / n;
    if (!isFinite(b) || isNaN(b)) return null;

    // R^2 Calculation
    const meanY = sumY / n;
    let ssTot = 0, ssRes = 0;
    trendLine.forEach(point => {
      const predictedY = m * point.week + b;
      ssTot += Math.pow(point.weight - meanY, 2);
      ssRes += Math.pow(point.weight - predictedY, 2);
    });
    const r2 = ssTot === 0 ? 1 : Math.max(0, 1 - (ssRes / ssTot));

    const currentPR = Math.max(...trendLine.map(t => t.weight));
    const predictedPR = currentPR + 2.5;

    // Current week relative to start
    const currentWeek = trendLine[trendLine.length - 1].week;
    
    // (predictedPR = m * x + b) => x = (predictedPR - b) / m
    const targetWeek = (predictedPR - b) / m;
    if (!isFinite(targetWeek) || isNaN(targetWeek)) return null;

    const rawWeeksToPR = Math.round(targetWeek - currentWeek);
    const weeksToPR = Math.min(52, Math.max(1, isNaN(rawWeeksToPR) ? 1 : rawWeeksToPR));

    const predictedDate = new Date();
    predictedDate.setDate(predictedDate.getDate() + weeksToPR * 7);

    // Sanity check de fecha para evitar RangeError: Invalid time value
    if (isNaN(predictedDate.getTime())) return null;

    let predictedDateIso: string;
    try {
      predictedDateIso = predictedDate.toISOString();
    } catch {
      return null;
    }

    let confidenceScore = (r2 * 70) + (Math.min(n, 10) / 10 * 30);
    const confidence = Math.round(Math.max(0, Math.min(100, confidenceScore)));

    // Generate trendLine data for the chart, including the predicted point
    const fullTrendLine = [...trendLine];
    fullTrendLine.push({ week: currentWeek + weeksToPR, weight: predictedPR });

    return {
      confidence,
      currentPR,
      predictedPR,
      weeksToPR,
      predictedDate: predictedDateIso,
      trendLine: fullTrendLine,
      regressionData: { slope: parseFloat(m.toFixed(2)), r2: parseFloat(r2.toFixed(2)) }
    };
  }
}
