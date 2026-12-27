import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AssignedExerciseOverrideService } from './assigned-exercise-override.service';
import { applyExerciseOverride, Exercise } from '../models/routine.model';

describe('AssignedExerciseOverrideService & applyExerciseOverride', () => {
  let service: AssignedExerciseOverrideService;

  const baseExercise: Exercise = {
    id: 're-1',
    catalogExerciseId: 'cat-bench',
    name: 'Press de banca',
    sets: 3,
    reps: 10,
    targetWeight: 60,
    restSeconds: 90,
    notes: 'Nota base',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AssignedExerciseOverrideService],
    });
    service = TestBed.inject(AssignedExerciseOverrideService);
  });

  it('should resolve effective prescription with COALESCE(override, template) without mutating template', () => {
    const clientA = applyExerciseOverride(baseExercise, {
      assignedRoutineId: 'ar-a',
      routineExerciseId: 're-1',
      sets: null,
      reps: '6-8',
      targetWeight: 90,
      restSeconds: null,
      targetRpe: 8.5,
      targetRir: null,
      notes: null,
    });

    const clientB = applyExerciseOverride(baseExercise, {
      assignedRoutineId: 'ar-b',
      routineExerciseId: 're-1',
      targetWeight: 42.5,
    });

    const untouched = applyExerciseOverride(baseExercise, null);

    // Atleta A: hereda sets=3, rest=90, notes='Nota base'; aplica reps='6-8' (num 6), peso=90, RPE=8.5
    expect(clientA.sets).toBe(3);
    expect(clientA.reps).toBe(6);
    expect(clientA.repsLabel).toBe('6-8');
    expect(clientA.targetWeight).toBe(90);
    expect(clientA.restSeconds).toBe(90);
    expect(clientA.targetRpe).toBe(8.5);
    expect(clientA.notes).toBe('Nota base');
    expect(clientA.hasOverride).toBe(true);

    // Atleta B: solo cambia peso a 42.5, hereda todo lo demás
    expect(clientB.targetWeight).toBe(42.5);
    expect(clientB.sets).toBe(3);
    expect(clientB.reps).toBe(10);
    expect(clientB.repsLabel).toBe('10');
    expect(clientB.hasOverride).toBe(true);

    // Sin override: plantilla intacta
    expect(untouched.targetWeight).toBe(60);
    expect(untouched.repsLabel).toBe('10');
    expect(untouched.hasOverride).toBe(false);
    expect(baseExercise.targetWeight).toBe(60);
  });

  it('should upsert delta using composite unique key onConflict assigned_routine_id,routine_exercise_id', async () => {
    const upsertSpy = vi.fn((_payload: any, _opts: any) => ({
      select: () => ({
        single: () =>
          Promise.resolve({
            data: {
              id: 'ov-1',
              assigned_routine_id: 'ar-a',
              routine_exercise_id: 're-1',
              sets: null,
              reps: '8-10',
              target_weight: 85,
              rest_seconds: null,
              target_rpe: 8,
              target_rir: null,
              notes: null,
            },
            error: null,
          }),
      }),
    }));
    (service as any).sb = { from: () => ({ upsert: upsertSpy }) };

    const saved = await service.saveOverride('ar-a', 're-1', {
      reps: ' 8-10 ',
      targetWeight: 85,
      targetRpe: 8,
    });

    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        assigned_routine_id: 'ar-a',
        routine_exercise_id: 're-1',
        sets: null,
        reps: '8-10',
        target_weight: 85,
        target_rpe: 8,
      }),
      { onConflict: 'assigned_routine_id,routine_exercise_id' }
    );
    expect(saved?.targetWeight).toBe(85);
    expect(saved?.reps).toBe('8-10');
  });

  it('should delete override when saving an all-empty delta', async () => {
    const resetSpy = vi.spyOn(service, 'resetOverride').mockResolvedValue();

    const result = await service.saveOverride('ar-a', 're-1', {
      sets: null,
      reps: '   ',
      targetWeight: null,
      restSeconds: null,
      targetRpe: null,
      targetRir: null,
      notes: '',
    });

    expect(resetSpy).toHaveBeenCalledWith('ar-a', 're-1');
    expect(result).toBeNull();
  });
});

