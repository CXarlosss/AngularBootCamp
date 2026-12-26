import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExerciseCatalogService } from './exercise-catalog.service';
import {
  exerciseGroupingKey,
  matchesExercise,
  normalizeExerciseName,
} from '../models/exercise-catalog.model';

describe('ExerciseCatalogService & catalog helpers', () => {
  let service: ExerciseCatalogService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ExerciseCatalogService],
    });
    service = TestBed.inject(ExerciseCatalogService);
    service.exercises.set([
      {
        id: 'cat-bench',
        coachId: null,
        name: 'Press de banca',
        normalizedName: 'press de banca',
        muscleGroup: 'Pecho',
        equipment: 'Barra',
        aliases: ['Press banca', 'Bench press'],
      },
      {
        id: 'cat-squat',
        coachId: null,
        name: 'Sentadilla con barra',
        normalizedName: 'sentadilla con barra',
        muscleGroup: 'Pierna',
        equipment: 'Barra',
        aliases: ['Sentadilla', 'Back squat'],
      },
    ]);
  });

  it('should search by canonical name, alias, and muscle group', () => {
    expect(service.search('bench press')[0]?.id).toBe('cat-bench');
    expect(service.search('  PRESS   BANCA ')[0]?.id).toBe('cat-bench');
    expect(service.search('pierna')[0]?.id).toBe('cat-squat');
  });

  it('should find exact matches across name and aliases ignoring case and extra whitespace', () => {
    expect(service.findExactMatch('  Press   Banca  ')?.id).toBe('cat-bench');
    expect(service.findExactMatch('SENTADILLA')?.id).toBe('cat-squat');
    expect(service.findExactMatch('Remo Seal Privado')).toBeNull();
  });

  it('should return existing exercise without inserting when createCustomExercise matches an alias', async () => {
    const insertSpy = vi.fn();
    (service as any).sb = { from: () => ({ insert: insertSpy }) };

    const result = await service.createCustomExercise('Press banca', 'coach-1');

    expect(result.id).toBe('cat-bench');
    expect(insertSpy).not.toHaveBeenCalled();
  });

  it('should create a new private exercise for the coach and append it to the catalog signal', async () => {
    const mockRow = {
      id: 'cat-custom-1',
      coach_id: 'coach-1',
      name: 'Remo Seal Privado',
      normalized_name: 'remo seal privado',
      muscle_group: 'Espalda',
      equipment: null,
      aliases: [],
    };

    const insertSpy = vi.fn(() => ({
      select: () => ({
        single: () => Promise.resolve({ data: mockRow, error: null }),
      }),
    }));
    (service as any).sb = { from: () => ({ insert: insertSpy }) };

    const created = await service.createCustomExercise('  Remo   Seal Privado ', 'coach-1', {
      muscleGroup: 'Espalda',
    });

    expect(created.id).toBe('cat-custom-1');
    expect(insertSpy).toHaveBeenCalledWith({
      coach_id: 'coach-1',
      name: 'Remo Seal Privado',
      muscle_group: 'Espalda',
      equipment: null,
    });
    expect(service.exercises().some((e) => e.id === 'cat-custom-1')).toBe(true);
  });

  it('should group and match renamed exercises when catalogExerciseId matches, and fall back to normalized name for legacy sets', () => {
    // Renombrado completo de texto, mismo catalogExerciseId -> DEBE cruzar historial
    expect(
      matchesExercise(
        { exerciseId: 'old-row', catalogExerciseId: 'cat-bench', exerciseName: 'Press banca' },
        { exerciseId: 'new-row', catalogExerciseId: 'cat-bench', exerciseName: 'Press de pecho plano v2' }
      )
    ).toBe(true);

    // Distinto catalogExerciseId -> NO debe cruzarse aunque coincida algo más
    expect(
      matchesExercise(
        { exerciseId: 'row-1', catalogExerciseId: 'cat-bench', exerciseName: 'Press' },
        { exerciseId: 'row-2', catalogExerciseId: 'cat-squat', exerciseName: 'Press' }
      )
    ).toBe(false);

    // Fallback legacy cuando catalogExerciseId es null
    expect(
      matchesExercise(
        { exerciseId: 'old-row', catalogExerciseId: null, exerciseName: '  Press   Banca ' },
        { exerciseId: 'new-row', catalogExerciseId: null, exerciseName: 'press banca' }
      )
    ).toBe(true);

    expect(exerciseGroupingKey('cat-bench', 'Press banca', 'ex-1')).toBe('cat-bench');
    expect(exerciseGroupingKey(null, '  Press   Banca ', 'ex-1')).toBe('press banca');
    expect(normalizeExerciseName('  Press   de  Banca ')).toBe('press de banca');
  });
});

