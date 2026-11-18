import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { WorkoutStore } from './workout.store';
import { WorkoutService } from '../core/services/workout.service';
import { AuthService } from '../core/auth/auth.service';
import { WorkoutEventsService } from '../core/services/workout-events.service';
import { RankService } from '../core/services/rank.service';
import { SyncQueueService } from '../core/services/sync-queue.service';
import { ToastService } from '../shared/services/toast/toast.service';

describe('WorkoutStore', () => {
  let store: any;
  let mockWorkoutSvc: any;
  let mockAuth: any;
  let mockEvents: any;
  let mockRankSvc: any;
  let mockSyncQueue: any;
  let mockToast: any;

  beforeEach(() => {
    mockWorkoutSvc = {
      isDayCompleted: () => Promise.resolve(false),
      getActiveWorkoutLog: () => Promise.resolve(null),
      createWorkoutLog: () => Promise.resolve({ id: 'log-123' })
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
      calcFullRank: () => ({ rank: { level: 0, name: 'Recruta' }, division: 0, divLabel: 'IV' })
    };

    mockSyncQueue = {
      enqueue: vi.fn().mockResolvedValue(1)
    };

    mockToast = {
      show: vi.fn()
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
    // 1. Iniciar un workout
    await store.startWorkout('ar-1', 'r-1', 'client-1', 'day-1');

    // 2. Registrar dos series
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

    // 3. Completar el entrenamiento
    await store.completeWorkout('Día 1');

    // 4. Verificar que se emitió exactamente una vez
    expect(mockEvents.emit).toHaveBeenCalledTimes(1);

    // 5. Verificar contenido del evento
    // Volumen esperado: (80 * 10) + (85 * 8) = 800 + 680 = 1480
    expect(mockEvents.emit).toHaveBeenCalledWith({
      clientId: 'client-1',
      coachId: 'coach-1',
      clientName: 'Carlos Test',
      totalSets: 2,
      totalVolume: 1480
    });

    // 6. Verificar que la sesión se encoló en syncQueue
    expect(mockSyncQueue.enqueue).toHaveBeenCalledTimes(1);
    expect(mockSyncQueue.enqueue).toHaveBeenCalledWith('workout_session', expect.anything());

    // 7. Verificar que el activeLog se limpió
    expect(store.activeLog()).toBeNull();
  });
});

