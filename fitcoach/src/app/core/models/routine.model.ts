export interface Exercise {
  id: string;
  catalogExerciseId?: string | null;
  name: string;
  sets: number;
  reps: number;
  /** Representación textual de repeticiones (p. ej. '8-10' cuando hay rango en override) */
  repsLabel?: string;
  targetWeight?: number;
  restSeconds: number;
  targetRpe?: number | null;
  targetRir?: number | null;
  notes?: string;
  hasOverride?: boolean;
}

export interface ExerciseOverride {
  id?: string;
  assignedRoutineId: string;
  routineExerciseId: string;
  sets?: number | null;
  reps?: string | null;
  targetWeight?: number | null;
  restSeconds?: number | null;
  targetRpe?: number | null;
  targetRir?: number | null;
  notes?: string | null;
}

export interface RoutineDay {
  id: string;
  dayNumber: number;       // 1=Lunes … 7=Domingo
  label: string;           // "Pecho y tríceps"
  exercises: Exercise[];
}

export interface Routine {
  id: string;
  name: string;
  goal: 'strength' | 'hypertrophy' | 'weight_loss' | 'mobility';
  coachId: string;
  days: RoutineDay[];
  isTemplate: boolean;
  createdAt: Date;
}

export interface AssignedRoutine {
  id: string;
  clientId: string;
  routineId: string;
  routine?: Routine;       // join en la query
  startDate: Date;
  status: 'active' | 'completed' | 'paused';
}

/**
 * Resuelve la prescripción efectiva de un ejercicio combinando la plantilla base
 * con el delta opcional del atleta (COALESCE(override.col, template.col)).
 */
export function applyExerciseOverride(
  base: Exercise,
  override?: ExerciseOverride | null
): Exercise {
  if (!override) {
    return {
      ...base,
      repsLabel: base.repsLabel ?? String(base.reps),
      hasOverride: false,
    };
  }

  const effectiveRepsLabel =
    override.reps != null && override.reps.trim().length > 0
      ? override.reps.trim()
      : (base.repsLabel ?? String(base.reps));

  // Extraer el primer número para cálculos numéricos (p. ej. '8-10' -> 8)
  const parsedReps = parseInt(effectiveRepsLabel, 10);
  const effectiveRepsNum = Number.isFinite(parsedReps) && parsedReps > 0 ? parsedReps : base.reps;

  return {
    ...base,
    sets: override.sets ?? base.sets,
    reps: effectiveRepsNum,
    repsLabel: effectiveRepsLabel,
    targetWeight:
      override.targetWeight !== undefined && override.targetWeight !== null
        ? Number(override.targetWeight)
        : base.targetWeight,
    restSeconds: override.restSeconds ?? base.restSeconds,
    targetRpe: override.targetRpe ?? base.targetRpe ?? null,
    targetRir: override.targetRir ?? base.targetRir ?? null,
    notes: override.notes !== undefined && override.notes !== null ? override.notes : base.notes,
    hasOverride: true,
  };
}
