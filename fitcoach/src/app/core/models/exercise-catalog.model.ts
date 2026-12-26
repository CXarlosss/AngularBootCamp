export interface CatalogExercise {
  id: string;
  coachId: string | null;
  name: string;
  normalizedName: string;
  muscleGroup?: string | null;
  equipment?: string | null;
  aliases: string[];
}

export function normalizeExerciseName(name?: string | null): string {
  return (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Clave estable de agrupación con fallback (equivalente al SQL
 * COALESCE(catalog_exercise_id::text, normalize_exercise_name(exercise_name))).
 */
export function exerciseGroupingKey(
  catalogExerciseId?: string | null,
  exerciseName?: string | null,
  fallbackId?: string | null
): string {
  if (catalogExerciseId && catalogExerciseId.trim().length > 0) {
    return catalogExerciseId.trim();
  }
  const norm = normalizeExerciseName(exerciseName);
  if (norm.length > 0) return norm;
  return fallbackId ?? '';
}

/**
 * Determina si una serie pertenece al mismo ejercicio lógico que el objetivo.
 * Si ambos tienen catalogExerciseId, compara por esa identidad estable (inmune a renombrados).
 * Si alguno es legacy (sin catalogExerciseId), hace fallback a exerciseId o nombre normalizado.
 */
export function matchesExercise(
  set: { exerciseId?: string; catalogExerciseId?: string | null; exerciseName?: string },
  target: { exerciseId?: string; catalogExerciseId?: string | null; exerciseName?: string }
): boolean {
  if (set.catalogExerciseId && target.catalogExerciseId) {
    return set.catalogExerciseId === target.catalogExerciseId;
  }
  if (target.exerciseId && set.exerciseId === target.exerciseId) {
    return true;
  }
  const setNorm = normalizeExerciseName(set.exerciseName);
  const targetNorm = normalizeExerciseName(target.exerciseName);
  return setNorm.length > 0 && targetNorm.length > 0 && setNorm === targetNorm;
}

