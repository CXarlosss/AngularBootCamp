import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExerciseHistoryService } from './exercise-history.service';
import { WeightSuggestionService } from './weight-suggestion.service';
import { WorkoutStore } from '../../state/workout.store';
import { WorkoutService } from './workout.service';
import { AuthService } from '../auth/auth.service';
import { WorkoutEventsService } from './workout-events.service';
import { RankService } from './rank.service';
import { SyncQueueService } from './sync-queue.service';
import { ToastService } from '../../shared/services/toast/toast.service';
import { SetLog, WorkoutLog } from '../models/workout-log.model';

describe('Real training logger (warmups & in-session substitution)', () => {
  let store: InstanceType<typeof WorkoutStore>;
  let historySvc: ExerciseHistoryService;
  let suggestionSvc: WeightSuggestionService;
  let mockWorkoutSvc: {
    isDayCompleted: ReturnType<typeof vi.fn>;
    getClientHistory: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();

    mockWorkoutSvc = {
      isDayCompleted: vi.fn().mockResolvedValue(false),
      getClientHistory: vi.fn().mockResolvedValue([]),
    };

    TestBed.configureTestingModule({
      providers: [
        WorkoutStore,
        ExerciseHistoryService,
        WeightSuggestionService,
        { provide: WorkoutService, useValue: mockWorkoutSvc },
        { provide: AuthService, useValue: { profile: () => null, user: () => null } },
        { provide: WorkoutEventsService, useValue: { emit: vi.fn() } },
        { provide: RankService, useValue: { athleteRank: () => null } },
        { provide: SyncQueueService, useValue: { enqueue: vi.fn().mockResolvedValue(undefined) } },
        { provide: ToastService, useValue: { error: vi.fn(), success: vi.fn() } },
      ],
    });

    store = TestBed.inject(WorkoutStore);
    historySvc = TestBed.inject(ExerciseHistoryService);
    suggestionSvc = TestBed.inject(WeightSuggestionService);
  });

  const makeHistoryLog = (id: string, daysAgo: number, sets: SetLog[]): WorkoutLog => ({
    id,
    clientId: 'c-1',
    assignedRoutineId: 'ar-1',
    routineId: 'r-1',
    dayId: 'd-1',
    loggedDate: new Date(Date.now() - daysAgo * 86400000),
    completed: true,
    sets,
  });

  it('excludes warmup sets from history, PRs, last performance, and weight suggestions', async () => {
    const pastLog = makeHistoryLog('w-past', 7, [
      {
        id: 's-warm-heavy',
        exerciseId: 'ex-1',
        catalogExerciseId: 'cat-bench',
        exerciseName: 'Press banca',
        setNumber: 0,
        weightKg: 140, // Warmup outlier must NEVER pollute PR or suggestion
        repsDone: 10,
        isWarmup: true,
        completedAt: new Date(Date.now() - 7 * 86400000),
      },
      {
        id: 's-work-1',
        exerciseId: 'ex-1',
        catalogExerciseId: 'cat-bench',
        exerciseName: 'Press banca',
        setNumber: 1,
        weightKg: 80,
        repsDone: 10,
        isWarmup: false,
        actualRpe: 8.5,
        completedAt: new Date(Date.now() - 7 * 86400000),
      },
    ]);

    mockWorkoutSvc.getClientHistory.mockResolvedValue([pastLog]);
    await store.loadHistory('c-1');

    const lastPerf = store.getLastPerformance('ex-1', 'Press banca', 'cat-bench');
    expect(lastPerf?.id).toBe('s-work-1');
    expect(lastPerf?.weightKg).toBe(80);

    const hist = historySvc.getExerciseHistory('ex-1', 'Press banca', 'cat-bench');
    expect(hist.pr?.weight).toBe(80);
    expect(hist.lastWeek?.maxWeight).toBe(80);
    expect(hist.lastWeek?.totalVolume).toBe(800);

    const suggestion = suggestionSvc.getSuggestion('ex-1', 8, 'Press banca', 'cat-bench');
    expect(suggestion).not.toBeNull();
    expect(suggestion?.lastWeekBest?.weight).toBe(80);
    expect(suggestion?.suggestedWeight).toBe(82.5);
  });

  it('stores exercise substitution strictly on activeLog and reloads substitute history by catalogExerciseId', async () => {
    const dbPressHistory = makeHistoryLog('w-db-1', 5, [
      {
        id: 's-db-1',
        exerciseId: 'ex-other-slot',
        catalogExerciseId: 'cat-db-press',
        exerciseName: 'Press mancuernas',
        setNumber: 1,
        weightKg: 32,
        repsDone: 10,
        isWarmup: false,
        completedAt: new Date(Date.now() - 5 * 86400000),
      },
    ]);

    mockWorkoutSvc.getClientHistory.mockResolvedValue([dbPressHistory]);
    await store.loadHistory('c-1');
    await store.startWorkout('ar-1', 'r-1', 'c-1', 'd-2');

    store.substituteExercise('ex-bench-slot', {
      catalogExerciseId: 'cat-db-press',
      name: 'Press mancuernas',
      originalCatalogId: 'cat-bench',
    });

    const active = store.activeLog();
    expect(active?.substitutedExercises?.['ex-bench-slot']).toEqual({
      catalogExerciseId: 'cat-db-press',
      name: 'Press mancuernas',
      originalCatalogId: 'cat-bench',
    });

    // Persisted in localStorage for current session recovery
    const saved = JSON.parse(localStorage.getItem('active_workout') || '{}');
    expect(saved.substitutedExercises?.['ex-bench-slot']?.catalogExerciseId).toBe('cat-db-press');

    // History and suggestion for substitute resolve cleanly by catalogExerciseId
    const subHistory = historySvc.getExerciseHistory('', 'Press mancuernas', 'cat-db-press');
    expect(subHistory.lastWeek?.maxWeight).toBe(32);

    const subSuggestion = suggestionSvc.getSuggestion('', 8, 'Press mancuernas', 'cat-db-press');
    expect(subSuggestion?.lastWeekBest?.weight).toBe(32);

    // Restoring removes substitution cleanly
    store.substituteExercise('ex-bench-slot', null);
    expect(store.activeLog()?.substitutedExercises?.['ex-bench-slot']).toBeUndefined();
  });
});
