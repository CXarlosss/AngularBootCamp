import { TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA, signal, ɵresolveComponentResources } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { WorkoutSummaryComponent } from './components/workout-summary.component';
import { WorkoutUndoBarComponent } from './components/workout-undo-bar.component';
import { TodayWorkoutComponent } from './today-workout.component';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { WeightComparisonComponent } from '../../../shared/ui/weight-comparison/weight-comparison.component';
import { WeightSuggestionComponent } from '../../../shared/ui/weight-suggestion/weight-suggestion.component';
import { PRPredictionComponent } from '../../../shared/ui/pr-prediction/pr-prediction.component';
import { WorkoutRestTimerComponent } from './components/workout-rest-timer.component';
import { WorkoutSetEditorModalComponent } from './components/workout-set-editor-modal.component';
import { WorkoutThumbLoggerComponent } from './components/workout-thumb-logger.component';
import { WorkoutCompletedSetsComponent } from './components/workout-completed-sets.component';
import { ExerciseSubstituteControlComponent } from './components/exercise-substitute-control.component';
import { CompletedWorkoutSummary, WorkoutStore } from '../../../state/workout.store';
import { computeRankState } from '../../../core/progression/progression.catalog';
import { WorkoutService } from '../../../core/services/workout.service';
import { ClientRoutineService } from '../../../core/services/client-routine.service';
import { AuthService } from '../../../core/auth/auth.service';
import { RankService } from '../../../core/services/rank.service';
import { RestTimerService } from '../../../core/services/rest-timer.service';
import { HapticService } from '../../../core/services/haptic.service';
import { WakeLockService } from '../../../core/services/wake-lock.service';
import { SyncQueueService } from '../../../core/services/sync-queue.service';
import { TelemetryService } from '../../../core/services/telemetry.service';
import { RealtimeResilienceService } from '../../../core/services/realtime-resilience.service';
import { WorkoutEventsService } from '../../../core/services/workout-events.service';
import { ToastService } from '../../../shared/services/toast/toast.service';
import { ExerciseHistoryService } from '../../../core/services/exercise-history.service';
import { WeightSuggestionService } from '../../../core/services/weight-suggestion.service';
import { WorkoutXpAwardResult } from '../../../core/progression/progression.models';

describe('WorkoutSummaryComponent', () => {
  beforeAll(async () => {
    await ɵresolveComponentResources(() => Promise.resolve(''));
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [WorkoutSummaryComponent],
    });
    TestBed.overrideComponent(WorkoutSummaryComponent, {
      remove: { imports: [FcIconComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  it('renders sets, kilos, records, server-confirmed XP and XP remaining to next division', () => {
    const fixture = TestBed.createComponent(WorkoutSummaryComponent);
    const summary: CompletedWorkoutSummary = {
      workoutId: 'w-1',
      dayLabel: 'Empuje A',
      workingSetsCount: 12,
      warmupSetsCount: 2,
      totalVolumeKg: 6420,
      exercisesCompleted: 4,
      records: [
        { exerciseName: 'Press de banca', weightKg: 85, previousMaxKg: 80, deltaKg: 5 },
      ],
      xpStatus: 'confirmed',
      awardedXp: 145,
    };

    fixture.componentRef.setInput('summary', summary);
    fixture.componentRef.setInput('rankState', computeRankState(1350)); // Soldado III -> Faltan 150 XP para Soldado II
    fixture.componentRef.setInput('isOnline', true);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('12');
    expect(text).toContain('+2 cal.');
    expect(text).toContain('6,420');
    expect(text).toContain('Press de banca');
    expect(text).toContain('85 kg (+5 kg)');
    expect(text).toContain('+145 XP');
    expect(text).toContain('Confirmada');
    expect(text).toContain('Faltan 150 XP para Soldado II');
  });

  it('shows XP strictly as Pendiente (Sin conexión) when offline without inventing any XP figure', () => {
    const fixture = TestBed.createComponent(WorkoutSummaryComponent);
    const summary: CompletedWorkoutSummary = {
      workoutId: 'w-offline',
      dayLabel: 'Pierna B',
      workingSetsCount: 8,
      warmupSetsCount: 0,
      totalVolumeKg: 4800,
      exercisesCompleted: 3,
      records: [],
      xpStatus: 'pending',
      awardedXp: null,
    };

    fixture.componentRef.setInput('summary', summary);
    fixture.componentRef.setInput('rankState', computeRankState(1100)); // Soldado IV
    fixture.componentRef.setInput('isOnline', false);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Pendiente');
    expect(text).toContain('Sin conexión');
    expect(text).toContain('Antes de sincronizar esta sesión');
    expect(text).toContain('Faltan 400 XP para Soldado III');
    // Jamás muestra una XP inventada tipo "+XX XP"
    expect(text).not.toMatch(/\+\d[\d.,]*\s*XP/);
  });
});

describe('TodayWorkoutComponent — Deshacer 5 s y Resumen Final', () => {
  let isOnlineSig: ReturnType<typeof signal<boolean>>;
  let lastAwardSig: ReturnType<typeof signal<WorkoutXpAwardResult | null>>;
  let mockSyncQueue: any;
  let mockTimer: any;
  let mockRouter: any;

  const sampleRoutine = {
    id: 'ar-1',
    routineId: 'r-1',
    clientId: 'client-1',
    startDate: '2026-12-01',
    status: 'active',
    routine: {
      id: 'r-1',
      name: 'Fuerza Base',
      days: [
        {
          id: 'day-1',
          dayNumber: 1,
          label: 'Torso A',
          exercises: [
            {
              id: 'ex-1',
              catalogExerciseId: 'cat-bench',
              name: 'Press de banca',
              sets: 3,
              reps: 8,
              targetWeight: 80,
              restSeconds: 90,
            },
          ],
        },
      ],
    },
  };

  beforeAll(async () => {
    await ɵresolveComponentResources(() => Promise.resolve(''));
  });

  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    isOnlineSig = signal(true);
    lastAwardSig = signal<WorkoutXpAwardResult | null>(null);

    mockSyncQueue = {
      isOnline: isOnlineSig,
      isSyncing: signal(false),
      pendingCount: signal(0),
      lastWorkoutXpAward: lastAwardSig,
      enqueue: vi.fn().mockResolvedValue(1),
    };

    mockTimer = {
      isRunning: signal(false),
      secondsLeft: signal(0),
      totalSeconds: signal(0),
      start: vi.fn(() => mockTimer.isRunning.set(true)),
      stop: vi.fn(() => mockTimer.isRunning.set(false)),
      addSeconds: vi.fn(),
    };

    mockRouter = {
      navigate: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [TodayWorkoutComponent],
      providers: [
        WorkoutStore,
        {
          provide: WorkoutService,
          useValue: {
            isDayCompleted: vi.fn().mockResolvedValue(false),
            getClientHistory: vi.fn().mockResolvedValue([]),
          },
        },
        {
          provide: ClientRoutineService,
          useValue: {
            getActiveRoutine: vi.fn().mockResolvedValue(sampleRoutine),
            getCompletedDays: vi.fn().mockResolvedValue([]),
          },
        },
        {
          provide: AuthService,
          useValue: {
            profile: signal({ id: 'client-1', coachId: 'coach-1', fullName: 'Elena' }),
            user: signal({ id: 'client-1' }),
          },
        },
        {
          provide: RankService,
          useValue: {
            athleteRank: signal({
              xpTotal: 1100,
              rankLevel: 1,
              daysXp: 500,
              setsXp: 400,
              progressXp: 200,
            }),
            load: vi.fn().mockResolvedValue(undefined),
          },
        },
        { provide: RestTimerService, useValue: mockTimer },
        { provide: HapticService, useValue: { trigger: vi.fn() } },
        { provide: WakeLockService, useValue: { request: vi.fn(), release: vi.fn() } },
        { provide: SyncQueueService, useValue: mockSyncQueue },
        { provide: TelemetryService, useValue: { track: vi.fn() } },
        {
          provide: RealtimeResilienceService,
          useValue: { subscribe: vi.fn().mockReturnValue({ destroy: vi.fn() }) },
        },
        { provide: WorkoutEventsService, useValue: { emit: vi.fn() } },
        { provide: ToastService, useValue: { show: vi.fn(), error: vi.fn() } },
        { provide: ExerciseHistoryService, useValue: { getExerciseHistory: vi.fn().mockReturnValue(null) } },
        {
          provide: WeightSuggestionService,
          useValue: {
            getSuggestion: vi.fn().mockReturnValue(null),
            predictPR: vi.fn().mockReturnValue(null),
          },
        },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: {} } } },
      ],
    });

    TestBed.overrideComponent(WorkoutSummaryComponent, {
      remove: { imports: [FcIconComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    TestBed.overrideComponent(WorkoutUndoBarComponent, {
      remove: { imports: [FcIconComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    TestBed.overrideComponent(TodayWorkoutComponent, {
      remove: {
        imports: [
          FcIconComponent,
          SkeletonComponent,
          WeightComparisonComponent,
          WeightSuggestionComponent,
          PRPredictionComponent,
          WorkoutRestTimerComponent,
          WorkoutSetEditorModalComponent,
          WorkoutThumbLoggerComponent,
          WorkoutCompletedSetsComponent,
          ExerciseSubstituteControlComponent,
        ],
      },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    TestBed.overrideComponent(TodayWorkoutComponent, {
      set: { styleUrls: [], styles: [''] },
    });
    await TestBed.compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function initAndFlush(fixture: ReturnType<typeof TestBed.createComponent<TodayWorkoutComponent>>) {
    fixture.detectChanges();
    for (let i = 0; i < 12; i++) {
      await Promise.resolve();
    }
    fixture.detectChanges();
  }

  it('shows Undo bar for 5 s after logging a set and removes set + stops timer on Undo', async () => {
    const fixture = TestBed.createComponent(TodayWorkoutComponent);
    const comp = fixture.componentInstance;
    await initAndFlush(fixture);

    const state = comp.exerciseStates()[0];
    await comp.onSetLogged(
      {
        exerciseId: state.exercise.id,
        exerciseName: state.exercise.name,
        setNumber: 1,
        weightKg: 80,
        repsDone: 8,
        isWarmup: false,
      },
      state
    );
    fixture.detectChanges();

    expect(comp.workoutStore.activeLog()!.sets.length).toBe(1);
    expect(comp.pendingUndo()?.kind).toBe('logged');
    expect(mockTimer.start).toHaveBeenCalledWith(90);

    // Pulsar Deshacer revierte la serie y detiene el descanso
    comp.undoLastSetAction();
    fixture.detectChanges();

    expect(comp.workoutStore.activeLog()!.sets.length).toBe(0);
    expect(comp.pendingUndo()).toBeNull();
    expect(mockTimer.stop).toHaveBeenCalled();
  });

  it('auto-dismisses the Undo bar after 5000 ms', async () => {
    const fixture = TestBed.createComponent(TodayWorkoutComponent);
    const comp = fixture.componentInstance;
    await initAndFlush(fixture);

    const state = comp.exerciseStates()[0];
    await comp.onSetLogged(
      {
        exerciseId: state.exercise.id,
        exerciseName: state.exercise.name,
        setNumber: 1,
        weightKg: 80,
        repsDone: 8,
      },
      state
    );

    expect(comp.pendingUndo()).not.toBeNull();
    vi.advanceTimersByTime(4999);
    expect(comp.pendingUndo()).not.toBeNull();
    vi.advanceTimersByTime(2);
    expect(comp.pendingUndo()).toBeNull();
  });

  it('restores a deleted set with identical id and zero duplicates on sync', async () => {
    const fixture = TestBed.createComponent(TodayWorkoutComponent);
    const comp = fixture.componentInstance;
    await initAndFlush(fixture);

    const state = comp.exerciseStates()[0];
    await comp.onSetLogged(
      {
        exerciseId: state.exercise.id,
        exerciseName: state.exercise.name,
        setNumber: 1,
        weightKg: 80,
        repsDone: 8,
      },
      state
    );
    const originalSet = comp.workoutStore.activeLog()!.sets[0];

    comp.deleteSet(originalSet);
    expect(comp.workoutStore.activeLog()!.sets.length).toBe(0);
    expect(comp.pendingUndo()?.kind).toBe('deleted');

    // Deshacer restaura exactamente el mismo ID; un segundo intento no duplica
    comp.undoLastSetAction();
    comp.undoLastSetAction();

    const sets = comp.workoutStore.activeLog()!.sets;
    expect(sets.length).toBe(1);
    expect(sets[0].id).toBe(originalSet.id);

    await comp.completeWorkout();
    const enqueued = mockSyncQueue.enqueue.mock.calls[0][1];
    expect(enqueued.sets.map((s: any) => s.id)).toEqual([originalSet.id]);
  });

  it('shows offline summary as Pendiente and updates live when server XP award arrives later', async () => {
    isOnlineSig.set(false);
    const fixture = TestBed.createComponent(TodayWorkoutComponent);
    const comp = fixture.componentInstance;
    await initAndFlush(fixture);

    const state = comp.exerciseStates()[0];
    await comp.onSetLogged(
      {
        exerciseId: state.exercise.id,
        exerciseName: state.exercise.name,
        setNumber: 1,
        weightKg: 80,
        repsDone: 10,
      },
      state
    );

    await comp.completeWorkout();
    fixture.detectChanges();

    // No redirige inmediatamente; muestra resumen con XP pendiente
    expect(mockRouter.navigate).not.toHaveBeenCalled();
    expect(comp.completedSummary()?.xpStatus).toBe('pending');
    expect(comp.completedSummary()?.awardedXp).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Pendiente');
    expect(fixture.nativeElement.textContent).toContain('Sin conexión');

    // Al reconectar y llegar la respuesta del servidor para este workoutId, se confirma la XP real
    const workoutId = comp.completedSummary()!.workoutId;
    isOnlineSig.set(true);
    lastAwardSig.set({
      workoutLogId: workoutId,
      xpTotal: 1280,
      rankLevel: 1,
      rankDivision: 0,
      rankId: 'soldado',
      daysXp: 600,
      setsXp: 480,
      progressXp: 200,
      awardedXp: 180,
      alreadyAwarded: false,
    });
    fixture.detectChanges();

    expect(comp.completedSummary()?.xpStatus).toBe('confirmed');
    expect(comp.completedSummary()?.awardedXp).toBe(180);
    expect(comp.summaryRankState().xpToNext).toBe(220); // 1500 - 1280
    expect(fixture.nativeElement.textContent).toContain('+180 XP');
    expect(fixture.nativeElement.textContent).toContain('Faltan 220 XP para Soldado III');
  });
});

