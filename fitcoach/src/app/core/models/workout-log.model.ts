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
  prescribedSets?: number | null;
  prescribedReps?: string | null;
  prescribedWeightKg?: number | null;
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
  routineNameSnapshot?: string | null;
  dayLabelSnapshot?: string | null;
  dayNumberSnapshot?: number | null;
}
