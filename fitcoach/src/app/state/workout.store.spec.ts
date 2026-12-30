import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { WorkoutStore } from './workout.store';
import { WorkoutService } from '../core/services/workout.service';
import { AuthService } from '../core/auth/auth.service';
import { WorkoutEventsService } from '../core/services/workout-events.service';
import { RankService } from '../core/services/rank.service';
import { SyncQueueService } from '../core/services/sync-queue.service';
import { ToastService } from '../shared/services/toast/toast.service';
import { WorkoutXpAwardResult } from '../core/progression/progression.models';

describe('WorkoutStore', () => {
  let store: InstanceType<typeof WorkoutStore>;
  let mockWorkoutSvc: any;
  let mockAuth: any;
  let mockEvents: any;
  let mockRankSvc: any;
  let mockSyncQueue: any;
  let mockToast: any;
  let isOnlineSignal: ReturnType<typeof signal<boolean>>;
  let lastAwardSignal: ReturnType<typeof signal<WorkoutXpAwardResult | null>>;

  beforeEach(() => {
    localStorage.clear();
    isOnlineSignal = signal(true);
    lastAwardSignal = signal<WorkoutXpAwardResult | null>(null);

    mockWorkoutSvc = {
      isDayCompleted: () => Promise.resolve(false),
      getActiveWorkoutLog: () => Promise.resolve(null),
      createWorkoutLog: () => Promise.resolve({ id: 'log-123' }),
      getClientHistory: () => Promise.resolve([]),
    };

    mockAuth = {
      profile: signal({
        id: 'client-1',
        coachId: 'coach-1',
        fullName: 'Carlos Test'
      }),
      user: signal({ id: 'client-1' })
    };

    mockEvents = {
      emit: vi.fn(),
      workoutCompleted$: { next: vi.fn() }
    };

    mockRankSvc = {
      athleteRank: signal({ xpTotal: 100, rankLevel: 0, daysXp: 50, setsXp: 50, progressXp: 0 }),
      rankedUp: signal(null),
      calcFullRank: () => ({ rank: { level: 0, name: 'Recluta' }, division: 0, divLabel: 'IV' })
    };

    mockSyncQueue = {
      isOnline: isOnlineSignal,
      lastWorkoutXpAward: lastAwardSignal,
      enqueue: vi.fn().mockResolvedValue(1)
    };

    mockToast = {
      show: vi.fn(),
      error: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        WorkoutStore,
        { provide: WorkoutService, useValue: mockWorkoutSvc },
        { provide: AuthService, useValue: mockAuth },
        { provide: WorkoutEventsService, useValue: mockEvents },
        { provide: RankService, useValue: mockRankSvc },
        { provide: SyncQueueService, useValue: mockSyncQueue },
        { provide: ToastService, useValue: mockToast }
      ]
    });

    store = TestBed.inject(WorkoutStore);
  });

  it('should emit workoutCompleted exactly once with correct volume and sets on completeWorkout', async () => {
    await store.startWorkout('ar-1', 'r-1', 'client-1', 'day-1');

    await store.logSet({
      exerciseId: 'ex-1',
      exerciseName: 'Banca',
      setNumber: 1,
      weightKg: 80,
      repsDone: 10
    });

    await store.logSet({
      exerciseId: 'ex-1',
      exerciseName: 'Banca',
      setNumber: 2,
      weightKg: 85,
      repsDone: 8
    });

    const summary = await store.completeWorkout('Día 1');

    expect(mockEvents.emit).toHaveBeenCalledTimes(1);
    expect(mockEvents.emit).toHaveBeenCalledWith({
      clientId: 'client-1',
      coachId: 'coach-1',
      clientName: 'Carlos Test',
      totalSets: 2,
      totalVolume: 1480
    });

    expect(mockSyncQueue.enqueue).toHaveBeenCalledTimes(1);
    expect(mockSyncQueue.enqueue).toHaveBeenCalledWith('workout_session', expect.anything());
    expect(store.activeLog()).toBeNull();
    expect(summary).toMatchObject({
      dayLabel: 'Día 1',
      workingSetsCount: 2,
      warmupSetsCount: 0,
      totalVolumeKg: 1480,
      exercisesCompleted: 1,
      xpStatus: 'syncing',
      awardedXp: null,
    });
  });

  it('offline completeWorkout returns xpStatus=pending with null awardedXp and never mutates local rank XP', async () => {
    isOnlineSignal.set(false);
    mockWorkoutSvc.getClientHistory = () =>
      Promise.resolve([
        {
          id: 'prev-log',
          assignedRoutineId: 'ar-prev',
          routineId: 'r-1',
          clientId: 'client-1',
          dayId: 'day-1',
          loggedDate: new Date('2026-12-01'),
          completed: true,
          sets: [
            {
              id: 'prev-set-1',
              exerciseId: 'ex-1',
              exerciseName: 'Banca',
              setNumber: 1,
              weightKg: 80,
              repsDone: 8,
            },
          ],
        },
      ]);

    await store.loadHistory('client-1');
    await store.startWorkout('ar-1', 'r-1', 'client-1', 'day-1');

    await store.logSet({
      exerciseId: 'ex-1',
      exerciseName: 'Banca',
      setNumber: 1,
      weightKg: 60,
      repsDone: 10,
      isWarmup: true,
    });
    await store.logSet({
      exerciseId: 'ex-1',
      exerciseName: 'Banca',
      setNumber: 1,
      weightKg: 85,
      repsDone: 6,
      isWarmup: false,
    });

    const summary = await store.completeWorkout('Empuje A');

    expect(summary).not.toBeNull();
    expect(summary!.workingSetsCount).toBe(1);
    expect(summary!.warmupSetsCount).toBe(1);
    expect(summary!.totalVolumeKg).toBe(510);
    expect(summary!.records).toEqual([
      {
        exerciseName: 'Banca',
        weightKg: 85,
        previousMaxKg: 80,
        deltaKg: 5,
      },
    ]);
    expect(summary!.xpStatus).toBe('pending');
    expect(summary!.awardedXp).toBeNull();
    // Nunca inventa XP local
    expect(mockRankSvc.athleteRank().xpTotal).toBe(100);
  });

  it('restoreSet preserves original set id and original index idempotently without sync duplicates', async () => {
    await store.startWorkout('ar-1', 'r-1', 'client-1', 'day-1');

    const s1 = await store.logSet({
      exerciseId: 'ex-1',
      exerciseName: 'Sentadilla',
      setNumber: 1,
      weightKg: 100,
      repsDone: 5,
    });
    const s2 = await store.logSet({
      exerciseId: 'ex-1',
      exerciseName: 'Sentadilla',
      setNumber: 2,
      weightKg: 105,
      repsDone: 5,
    });

    expect(s1).not.toBeNull();
    expect(s2).not.toBeNull();

    const removed = store.removeSet(s1!.id);
    expect(removed).not.toBeNull();
    expect(removed!.index).toBe(0);
    expect(store.activeLog()!.sets.map((s) => s.id)).toEqual([s2!.id]);

    // Primera restauración recupera la serie exacta en el índice 0
    expect(store.restoreSet(removed!.removed, removed!.index)).toBe(true);
    // Segunda restauración (doble toque) es estrictamente idempotente
    expect(store.restoreSet(removed!.removed, removed!.index)).toBe(false);

    const activeSets = store.activeLog()!.sets;
    expect(activeSets.map((s) => s.id)).toEqual([s1!.id, s2!.id]);

    await store.completeWorkout('Pierna');
    const enqueuedPayload = mockSyncQueue.enqueue.mock.calls[0][1];
    const enqueuedIds = enqueuedPayload.sets.map((s: any) => s.id);
    expect(enqueuedIds).toEqual([s1!.id, s2!.id]);
    expect(new Set(enqueuedIds).size).toBe(2);
  });
});

