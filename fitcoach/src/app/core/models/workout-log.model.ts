export interface SetLog {
  id: string;
  exerciseId: string;
  catalogExerciseId?: string | null;
  exerciseName: string;
  setNumber: number;
  weightKg: number;
  repsDone: number;
  completedAt: Date;
  notes?: string;
  isWarmup?: boolean;
  actualRpe?: number | null;
  actualRir?: number | null;
  substitutedFromCatalogId?: string | null;
  prescribedSets?: number | null;
  prescribedReps?: string | null;
  prescribedWeightKg?: number | null;
}

export interface SubstitutedExerciseInfo {
  catalogExerciseId: string;
  name: string;
  originalCatalogId: string | null;
}

export interface WorkoutLog {
  id: string;
  clientId: string;
  assignedRoutineId: string;
  routineId: string;
  dayId: string;
  loggedDate: Date;
  completed: boolean;
  sets: SetLog[];
  exerciseNotes?: Record<string, string>;
  substitutedExercises?: Record<string, SubstitutedExerciseInfo>;
  routineNameSnapshot?: string | null;
  dayLabelSnapshot?: string | null;
  dayNumberSnapshot?: number | null;
}
