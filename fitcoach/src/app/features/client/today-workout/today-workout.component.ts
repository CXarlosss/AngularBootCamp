import { Component, inject, signal, computed, ChangeDetectionStrategy, OnInit, OnDestroy, effect, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute } from '@angular/router';
import { RealtimeResilienceService, ChannelHandle } from '../../../core/services/realtime-resilience.service';
import { supabase } from '../../../core/supabase.client';
import { WorkoutBlockedError } from '../../../core/models/errors.model';
import { WorkoutStore, CompletedWorkoutSummary } from '../../../state/workout.store';
import { ClientRoutineService } from '../../../core/services/client-routine.service';
import { AuthService } from '../../../core/auth/auth.service';
import { RankService } from '../../../core/services/rank.service';
import { computeRankState } from '../../../core/progression/progression.catalog';
import { ComputedRankState } from '../../../core/progression/progression.models';
import { RestTimerService } from '../../../core/services/rest-timer.service';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { HapticService } from '../../../core/services/haptic.service';
import { WakeLockService } from '../../../core/services/wake-lock.service';
import { AssignedRoutine, Exercise, RoutineDay } from '../../../core/models/routine.model';
import { SetLog } from '../../../core/models/workout-log.model';
import { CatalogExercise, matchesExercise } from '../../../core/models/exercise-catalog.model';
import { FormsModule } from '@angular/forms';
import { TelemetryService } from '../../../core/services/telemetry.service';
import { SyncQueueService } from '../../../core/services/sync-queue.service';
import { ExerciseHistoryService } from '../../../core/services/exercise-history.service';
import { WeightComparisonComponent } from '../../../shared/ui/weight-comparison/weight-comparison.component';
import { WeightSuggestionComponent } from '../../../shared/ui/weight-suggestion/weight-suggestion.component';
import { PRPredictionComponent } from '../../../shared/ui/pr-prediction/pr-prediction.component';
import { WeightSuggestionService, WeightSuggestion, PRPrediction } from '../../../core/services/weight-suggestion.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { WorkoutRestTimerComponent } from './components/workout-rest-timer.component';
import { WorkoutSetEditorModalComponent } from './components/workout-set-editor-modal.component';
import { WorkoutThumbLoggerComponent } from './components/workout-thumb-logger.component';
import { WorkoutCompletedSetsComponent } from './components/workout-completed-sets.component';
import { ExerciseSubstituteControlComponent } from './components/exercise-substitute-control.component';
import { WorkoutUndoBarComponent, PendingSetUndo } from './components/workout-undo-bar.component';
import { WorkoutSummaryComponent } from './components/workout-summary.component';

interface ActiveUndoAction extends PendingSetUndo {
  set: SetLog;
  index?: number;
  startedTimer?: boolean;
}

interface ExerciseState {
  exercise:         Exercise;
  originalExercise: Exercise;
  isSubstituted:    boolean;
  completedSets:    SetLog[];
  workingSets:      SetLog[];
  warmupSets:       SetLog[];
  isActive:         boolean;
  isDone:           boolean;
}

@Component({
  selector: 'fc-today-workout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, 
    FormsModule, 
    SkeletonComponent, 
    WeightComparisonComponent, 
    WeightSuggestionComponent, 
    PRPredictionComponent, 
    FcIconComponent,
    WorkoutRestTimerComponent,
    WorkoutSetEditorModalComponent,
    WorkoutThumbLoggerComponent,
    WorkoutCompletedSetsComponent,
    ExerciseSubstituteControlComponent,
    WorkoutUndoBarComponent,
    WorkoutSummaryComponent
  ],
  template: `
    <div class="workout-screen">

      <header class="workout-header">
        <button type="button" class="btn-back" (click)="confirmExit()" aria-label="Volver">
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </button>
        <div class="workout-meta">
          <h1 class="workout-title" [attr.title]="todayDay()?.label ?? 'Entrenamiento'">{{ todayDay()?.label ?? 'Entrenamiento' }}</h1>
          <div class="title-row">
            <p class="workout-progress tabular-nums">
              @if (completedSummary(); as done) {
                Sesión finalizada · {{ done.workingSetsCount }} {{ done.workingSetsCount === 1 ? 'serie' : 'series' }}
              } @else {
                {{ completedExercises() }} / {{ exerciseStates().length }} ejercicios
              }
            </p>
            <div class="sync-status-indicator">
              @if (realtimeStatus() === 'RECONNECTING') {
                <div class="status-badge pending" title="Reconectando tiempo real...">
                  <span class="pulse-dot orange"></span>
                  <span>Reconectando...</span>
                </div>
              } @else if (realtimeStatus() === 'DISCONNECTED') {
                <div class="status-badge offline" title="Desconectado del tiempo real">
                  <span class="pulse-dot amber"></span>
                  <span>Sin tiempo real</span>
                </div>
              } @else if (!syncQueue.isOnline()) {
                <div class="status-badge offline" title="Sin conexión. Guardando localmente.">
                  <span class="pulse-dot amber"></span>
                  <span>Offline</span>
                  @if (syncQueue.pendingCount() > 0) {
                    <span class="badge-count">{{ syncQueue.pendingCount() }}</span>
                  }
                </div>
              } @else if (syncQueue.isSyncing()) {
                <div class="status-badge syncing" title="Sincronizando...">
                  <span class="spinner-icon"></span>
                  <span>Sincronizando</span>
                </div>
              } @else if (syncQueue.pendingCount() > 0) {
                <div class="status-badge pending" title="Sincronización pendiente...">
                  <span class="pulse-dot orange"></span>
                  <span>Pendiente ({{ syncQueue.pendingCount() }})</span>
                </div>
              } @else {
                <div class="status-badge online" title="Conectado a la red">
                  <span class="pulse-dot green"></span>
                  <span>Conectado</span>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Anillo de progreso reactivo (Circunferencia: 2 * PI * 18 = 113.1) -->
        <div class="ring-wrapper overall-ring" [attr.aria-label]="'Progreso del entrenamiento: ' + (completedSummary() ? 100 : overallProgress()) + '%'">
          <svg viewBox="0 0 44 44" width="48" height="48" aria-hidden="true">
            <circle cx="22" cy="22" r="19"
              fill="none" stroke="var(--border)" stroke-width="2.5"/>
            <circle cx="22" cy="22" r="19"
              fill="none"
              stroke="var(--accent-vibrant)"
              stroke-width="3"
              [attr.stroke-dasharray]="((completedSummary() ? 100 : overallProgress()) / 100 * 119.38) + ' 119.38'"
              stroke-dashoffset="29.84"
              stroke-linecap="round"
              transform="rotate(-90 22 22)"
              class="overall-ring-progress"/>
          </svg>
          <div class="ring-text tabular-nums" [class.complete]="completedSummary() || allDone()">
            @if (completedSummary() || allDone()) { ✓ } @else { {{ overallProgress() }}% }
          </div>
        </div>
      </header>

      <!-- ── Timer de descanso persistente modular ── -->
      <fc-workout-rest-timer />

      <div class="workout-content">
        @if (completedSummary(); as summary) {
          <fc-workout-summary
            [summary]="summary"
            [rankState]="summaryRankState()"
            [isOnline]="syncQueue.isOnline()"
            (viewProgress)="router.navigate(['/client/progress'])"
            (goHome)="router.navigate(['/client/dashboard'])"
          />
        } @else if (isLoading()) {
          <div class="workout-layout" aria-busy="true" aria-label="Cargando entrenamiento">
            <fc-skeleton type="rect" [height]="320" />
            <div class="exercises-list">
              @for (i of [1,2]; track i) {
                <fc-skeleton type="exercise-card" />
              }
            </div>
          </div>
        } @else if (isDayDone()) {
          <div class="empty-state">
            <div class="empty-illustration" aria-hidden="true">✅</div>
            <p>¡Entrenamiento completado!</p>
            <span class="empty-sub">Ya has dado el máximo por hoy. Descansa y vuelve mañana 💪</span>
            <button type="button" class="btn-back-dash" (click)="router.navigate(['/client/dashboard'])">
              Volver al inicio
            </button>
          </div>
        } @else if (exerciseStates().length === 0) {
          <div class="empty-state">
            <fc-icon name="dumbbell" [size]="48" class="empty-illustration" aria-hidden="true"></fc-icon>
            <p>No hay ejercicios para hoy</p>
            <span class="empty-sub">Tu entrenador está preparando algo grande para ti</span>
          </div>
        } @else {
          <div class="workout-layout">
            <!-- ── Columna Principal / Workspace del Ejercicio Activo (primero en móvil, derecha en desktop) ── -->
            @if (activeExerciseState(); as activeState) {
              <section
                class="exercise-workspace"
                [class.is-done]="activeState.isDone"
                aria-label="Ejercicio activo"
              >
                <!-- Header compacto del ejercicio activo -->
                <div class="workspace-header">
                  <div class="ex-done-indicator" [class.active-badge]="!activeState.isDone" [class.done-badge]="activeState.isDone">
                    @if (activeState.isDone) {
                      <fc-icon name="check" [size]="16" aria-hidden="true"></fc-icon>
                    } @else {
                      <span class="ex-num tabular-nums">{{ activeExerciseIndex() + 1 }}</span>
                    }
                  </div>

                  <div class="workspace-meta">
                    <h2 class="workspace-title">{{ activeState.exercise.name }}</h2>
                    <p class="workspace-target tabular-nums">
                      @if (activeState.exercise.targetWeight) {
                        {{ activeState.exercise.targetWeight }}kg ·
                      }
                      {{ activeState.exercise.sets }} series ·
                      {{ activeState.exercise.restSeconds }}s descanso
                    </p>
                  </div>

                  <div class="ex-sets-summary tabular-nums">
                    <span class="sets-done">{{ activeState.workingSets.length }}</span>
                    <span class="sets-total">/{{ activeState.exercise.sets }}</span>
                  </div>
                </div>

                <div class="workspace-body">
                  <!-- Sustitución rápida en sesión desde el catálogo (nunca muta la rutina pautada) -->
                  @if (!workoutStore.activeLog()?.completed) {
                    <fc-exercise-substitute-control
                      [originalExerciseName]="activeState.originalExercise.name"
                      [currentCatalogId]="activeState.exercise.catalogExerciseId ?? null"
                      [isSubstituted]="activeState.isSubstituted"
                      (selected)="onSubstituteSelected($event, activeState)"
                      (restored)="onSubstituteRestored(activeState)"
                    />
                  }
                  <!-- Nota del entrenador arriba (colapsable si supera 2 líneas) -->
                  @if (activeState.exercise.notes) {
                    <div class="coach-note-callout">
                      <div class="coach-note-head">
                        <span class="coach-note-label">
                          <fc-icon name="info" [size]="15" aria-hidden="true"></fc-icon>
                          <span>Nota del entrenador</span>
                        </span>
                        @if (isLongCoachNote(activeState.exercise.notes)) {
                          <button
                            type="button"
                            class="coach-note-toggle"
                            (click)="coachNoteExpanded.set(!coachNoteExpanded())"
                            [attr.aria-expanded]="coachNoteExpanded()"
                          >
                            <span>{{ coachNoteExpanded() ? 'Ver menos' : 'Ver más' }}</span>
                            <fc-icon [name]="coachNoteExpanded() ? 'chevron-up' : 'chevron-down'" [size]="14" aria-hidden="true"></fc-icon>
                          </button>
                        }
                      </div>
                      <p
                        class="coach-note-text"
                        [class.clamped]="isLongCoachNote(activeState.exercise.notes) && !coachNoteExpanded()"
                      >
                        {{ activeState.exercise.notes }}
                      </p>
                    </div>
                  }

                  <!-- Series completadas colapsables -->
                  <fc-workout-completed-sets
                    [sets]="activeState.completedSets"
                    (editSet)="editSet($event)"
                  />

                  <!-- Logger principal arriba del pliegue + píldora inline de sugerencia -->
                  @if (!activeState.isDone && !workoutStore.activeLog()?.completed) {
                    <div class="logger-focus-block">
                      <fc-weight-suggestion
                        [compact]="true"
                        [suggestion]="activeSuggestion()"
                        (useSuggestion)="applySuggestion($event)"
                      />

                      <fc-workout-thumb-logger
                        [setNumber]="activeState.workingSets.length + 1"
                        [totalSets]="activeState.exercise.sets"
                        [exerciseId]="activeState.exercise.id"
                        [exerciseName]="activeState.exercise.name"
                        [previousSet]="lastSet(activeState)"
                        [targetWeight]="activeState.isSubstituted ? null : (activeState.exercise.targetWeight ?? null)"
                        [targetReps]="activeState.exercise.reps"
                        [targetRpe]="activeState.exercise.targetRpe ?? null"
                        [targetRir]="activeState.exercise.targetRir ?? null"
                        (setLogged)="onSetLogged($event, activeState)"
                      />
                    </div>
                  } @else if (activeState.isDone) {
                    <div class="exercise-done-banner">
                      <fc-icon name="check-circle" [size]="20" aria-hidden="true"></fc-icon>
                      <span>Ejercicio completado. Puedes editar cualquier serie tocando su ficha o dejar tus sensaciones abajo.</span>
                    </div>
                  }

                  <!-- Pestañas accesibles de contexto secundario -->
                  <div class="context-tabs-section">
                    <div class="context-tabs-bar" role="tablist" aria-label="Información adicional del ejercicio">
                      <button
                        type="button"
                        id="tab-history"
                        role="tab"
                        class="context-tab-btn"
                        [class.active]="activeContextTab() === 'history'"
                        [attr.aria-selected]="activeContextTab() === 'history' ? 'true' : 'false'"
                        aria-controls="panel-history"
                        [attr.tabindex]="activeContextTab() === 'history' ? 0 : -1"
                        (click)="activeContextTab.set('history')"
                        (keydown)="onContextTabKeydown($event)"
                      >
                        <fc-icon name="trending-up" [size]="16" aria-hidden="true"></fc-icon>
                        <span>Historial y PR</span>
                      </button>

                      <button
                        type="button"
                        id="tab-notes"
                        role="tab"
                        class="context-tab-btn"
                        [class.active]="activeContextTab() === 'notes'"
                        [attr.aria-selected]="activeContextTab() === 'notes' ? 'true' : 'false'"
                        aria-controls="panel-notes"
                        [attr.tabindex]="activeContextTab() === 'notes' ? 0 : -1"
                        (click)="activeContextTab.set('notes')"
                        (keydown)="onContextTabKeydown($event)"
                      >
                        <fc-icon name="message-square" [size]="16" aria-hidden="true"></fc-icon>
                        <span>Sensaciones y nota</span>
                        @if (exerciseNotes()[activeState.exercise.id]) {
                          <span class="tab-has-data-dot" aria-hidden="true"></span>
                          <span class="sr-only">con nota guardada</span>
                        }
                      </button>
                    </div>

                    @if (activeContextTab() === 'history') {
                      <div
                        id="panel-history"
                        role="tabpanel"
                        aria-labelledby="tab-history"
                        class="context-tabpanel"
                      >
                        @if (activeExerciseHistory(); as hist) {
                          @if (hist.thisWeek || hist.lastWeek) {
                            <fc-weight-comparison [history]="hist" />
                          }
                        }
                        <fc-pr-prediction [prediction]="activePrediction()" />
                        @if (!activePrediction() && !(activeExerciseHistory()?.thisWeek || activeExerciseHistory()?.lastWeek)) {
                          <p class="context-empty-hint">
                            Registra series en este ejercicio para ver tu comparativa semanal y récord personal.
                          </p>
                        }
                      </div>
                    }

                    @if (activeContextTab() === 'notes') {
                      <div
                        id="panel-notes"
                        role="tabpanel"
                        aria-labelledby="tab-notes"
                        class="context-tabpanel"
                      >
                        <div class="exercise-note-container">
                          <!-- Selector de sensaciones -->
                          <div class="feeling-selector" role="group" [attr.aria-label]="'Sensación en ' + activeState.exercise.name">
                            <button
                              type="button"
                              class="btn-feeling like"
                              [class.active]="exerciseNotes()[activeState.exercise.id]?.startsWith('👍')"
                              [attr.aria-pressed]="exerciseNotes()[activeState.exercise.id]?.startsWith('👍') ? 'true' : 'false'"
                              (click)="toggleFeeling(activeState.exercise.id, 'like')"
                            >
                              <fc-icon name="thumbs-up" [size]="16" aria-hidden="true"></fc-icon>
                              <span>Me ha gustado</span>
                            </button>
                            <button
                              type="button"
                              class="btn-feeling dislike"
                              [class.active]="exerciseNotes()[activeState.exercise.id]?.startsWith('👎')"
                              [attr.aria-pressed]="exerciseNotes()[activeState.exercise.id]?.startsWith('👎') ? 'true' : 'false'"
                              (click)="toggleFeeling(activeState.exercise.id, 'dislike')"
                            >
                              <fc-icon name="thumbs-down" [size]="16" aria-hidden="true"></fc-icon>
                              <span>No me ha gustado</span>
                            </button>
                          </div>

                          <div class="exercise-note" [class.has-note]="exerciseNotes()[activeState.exercise.id]">
                            <textarea
                              #noteArea
                              [value]="exerciseNotes()[activeState.exercise.id] ?? ''"
                              (input)="onNoteInput($event, activeState.exercise.id)"
                              (blur)="onNoteBlur(activeState.exercise.id, $event)"
                              (focus)="adjustTextareaHeight(noteArea)"
                              placeholder="Sensaciones, molestias o notas de este ejercicio..."
                              rows="2"
                              class="note-textarea"
                              [attr.aria-label]="'Nota del ejercicio ' + activeState.exercise.name"
                            ></textarea>
                            @if (exerciseNotes()[activeState.exercise.id]) {
                              <button
                                type="button"
                                class="clear-note"
                                (click)="clearNote(activeState.exercise.id)"
                                aria-label="Borrar nota"
                              >
                                <fc-icon name="x" [size]="16" aria-hidden="true"></fc-icon>
                              </button>
                            }
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </section>
            }

            <!-- ── Lista limpia de ejercicios del día (Rail sticky en desktop >= 1024px, debajo en móvil) ── -->
            <aside class="exercises-rail" aria-label="Ejercicios de hoy">
              <div class="rail-header">
                <h2 class="rail-heading">Ejercicios del día</h2>
                <span class="rail-counter tabular-nums">
                  {{ completedExercises() }}/{{ exerciseStates().length }}
                </span>
              </div>

              <div class="exercises-list">
                @for (state of exerciseStates(); track state.exercise.id; let i = $index) {
                  <div
                    class="exercise-card"
                    [class.active]="state.isActive && !state.isDone"
                    [class.selected]="state.isActive"
                    [class.done]="state.isDone"
                    [class.future]="!state.isActive && !state.isDone"
                  >
                    <button
                      type="button"
                      class="ex-card-header"
                      (click)="setActiveExercise(i)"
                      [attr.aria-current]="state.isActive ? 'true' : null"
                    >
                      <div class="ex-done-indicator">
                        @if (state.isDone) {
                          <fc-icon name="check" [size]="14" class="check" aria-hidden="true"></fc-icon>
                        } @else {
                          <span class="ex-num tabular-nums">{{ i + 1 }}</span>
                        }
                      </div>

                      <div class="ex-card-meta">
                        <h3 class="ex-card-name">{{ state.exercise.name }}</h3>
                        <p class="ex-card-target tabular-nums">
                          @if (state.exercise.targetWeight) {
                            {{ state.exercise.targetWeight }}kg ·
                          }
                          {{ state.exercise.sets }} series · {{ state.exercise.restSeconds }}s
                        </p>
                      </div>

                      <div class="ex-card-trailing">
                        @if (state.exercise.notes) {
                          <span class="ex-note-indicator" title="Tiene nota del entrenador">
                            <fc-icon name="info" [size]="14" ariaLabel="Tiene nota del entrenador"></fc-icon>
                          </span>
                        }
                        <div class="ex-sets-summary tabular-nums">
                          <span class="sets-done">{{ state.workingSets.length }}</span>
                          <span class="sets-total">/{{ state.exercise.sets }}</span>
                        </div>
                      </div>
                    </button>
                  </div>
                }
              </div>
            </aside>
          </div>
        }
      </div>

      <!-- ── Barra flotante de Deshacer (5 s tras marcar o borrar una serie) ── -->
      <fc-workout-undo-bar
        [action]="pendingUndo()"
        [raiseAboveTimer]="timer.isRunning()"
        (undone)="undoLastSetAction()"
      />

      <!-- ── Banner completar ── -->
      @if (!completedSummary() && (allDone() || totalSets() > 0 || hasActiveNotes()) && !workoutStore.activeLog()?.completed) {
        <div class="complete-banner">
          <div class="complete-stats tabular-nums">
            <span><span class="cs-value">{{ totalSets() }}</span> series</span>
            <span class="cs-sep" aria-hidden="true">·</span>
            <span><span class="cs-value">{{ totalVolume() | number:'1.0-0' }}</span> kg vol.</span>
          </div>
          <button
            type="button"
            class="btn-complete"
            [disabled]="workoutStore.loading()"
            (click)="completeWorkout()"
          >
            {{ workoutStore.loading() ? 'Guardando...' : 'Completar entrenamiento' }}
          </button>
        </div>
      }

    </div>

    @if (editingSet(); as set) {
      <fc-workout-set-editor-modal
        [set]="set"
        (saved)="onSetEditorSaved($event)"
        (deleted)="deleteSet($event)"
        (closed)="editingSet.set(null)"
      />
    }

    <!-- Capa 3: Modal de bloqueo remoto (Grace Period) -->
    @if (isDayBlockedRemotely()) {
      <div class="remote-block-overlay" role="dialog" aria-modal="true" aria-labelledby="remote-block-title">
        <div class="remote-block-modal">
          <div class="modal-icon" aria-hidden="true">
            <fc-icon name="lock" [size]="32" aria-hidden="true"></fc-icon>
          </div>
          <h2 id="remote-block-title">Entrenamiento Finalizado</h2>
          <p>Esta sesión ha sido marcada como completada desde otro dispositivo.</p>
          <div class="sets-summary">
            <span class="count tabular-nums">{{ workoutStore.activeLog()?.sets?.length || 0 }}</span>
            <span class="label">series registradas hoy</span>
          </div>
          <button type="button" class="btn-primary" (click)="router.navigate(['/client/progress'])">
            Ver mi progreso
          </button>
        </div>
      </div>
    }
  `,
  styleUrls: ['./today-workout.component.css']
})
export class TodayWorkoutComponent implements OnInit, OnDestroy {
  private sb = supabase;
  workoutStore = inject(WorkoutStore);
  exerciseHistorySvc = inject(ExerciseHistoryService);
  clientRoutineSvc = inject(ClientRoutineService);
  auth         = inject(AuthService);
  rankSvc      = inject(RankService);
  timer        = inject(RestTimerService);
  haptic       = inject(HapticService);
  private wakeLock = inject(WakeLockService);
  router       = inject(Router);
  syncQueue    = inject(SyncQueueService);
  private telemetry    = inject(TelemetryService);
  private route = inject(ActivatedRoute);
  private suggestionSvc = inject(WeightSuggestionService);


  isLoading = signal(true);
  activeExerciseIndex = signal(0);
  activeRoutine = signal<AssignedRoutine | null>(null);
  selectedDayId = signal<string | null>(null);
  completedDaysList = signal<string[]>([]);
  isDayDone     = signal(false);
  isDayBlockedRemotely = signal(false);
  editingSet    = signal<SetLog | null>(null);
  completedSummary = signal<CompletedWorkoutSummary | null>(null);
  pendingUndo = signal<ActiveUndoAction | null>(null);

  private undoTimerId: ReturnType<typeof setTimeout> | null = null;
  private xpSyncFallbackTimerId: ReturnType<typeof setTimeout> | null = null;
  private undoSeq = 0;

  summaryRankState = computed<ComputedRankState>(() => {
    const summary = this.completedSummary();
    const award = this.syncQueue.lastWorkoutXpAward();
    if (summary && award && award.workoutLogId === summary.workoutId) {
      return computeRankState(award.xpTotal);
    }
    return computeRankState(this.rankSvc.athleteRank()?.xpTotal ?? 0);
  });
  
  private readonly realtimeResilience = inject(RealtimeResilienceService);
  readonly realtimeStatus = signal<'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED'>('CONNECTED');
  private completedDaysHandle?: ChannelHandle;

  // Señales de presentación para el workspace activo (Opción A)
  activeContextTab = signal<'history' | 'notes'>('history');
  coachNoteExpanded = signal(false);

  // Señales auxiliares para el formulario de edición
  editWeight    = signal(0);
  editReps      = signal(10);

  activeExerciseState = computed((): ExerciseState | null => {
    const states = this.exerciseStates();
    if (!states.length) return null;
    const i = this.activeExerciseIndex();
    return states[i] ?? states[0];
  });

  activeExerciseHistory = computed(() => {
    const state = this.activeExerciseState();
    if (!state) return null;
    const lookupId = state.isSubstituted ? '' : state.exercise.id;
    return this.exerciseHistorySvc.getExerciseHistory(
      lookupId,
      state.exercise.name,
      state.exercise.catalogExerciseId
    );
  });

  // Computed para las sugerencias del ejercicio activo
  activeSuggestion = computed(() => {
    const state = this.activeExerciseState();
    if (!state) return null;
    const lookupId = state.isSubstituted ? '' : state.exercise.id;
    return this.suggestionSvc.getSuggestion(
      lookupId,
      state.exercise.reps,
      state.exercise.name,
      state.exercise.catalogExerciseId
    );
  });

  activePrediction = computed(() => {
    const state = this.activeExerciseState();
    if (!state) return null;
    const lookupId = state.isSubstituted ? '' : state.exercise.id;
    return this.suggestionSvc.predictPR(
      lookupId,
      state.exercise.name,
      state.exercise.catalogExerciseId
    );
  });

  // Map de notas por exerciseId (en memoria durante el workout)
  exerciseNotes = signal<Record<string, string | undefined>>({});

  protected Math = Math;

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.editingSet()) {
      this.editingSet.set(null);
    }
  }

  constructor() {
    // Efecto para auto-scrollear al workspace activo en móvil al cambiar de ejercicio
    effect(() => {
      const index = this.activeExerciseIndex();
      if (index === 0) return; // En carga inicial no desplazar la pantalla
      setTimeout(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
          const workspace = document.querySelector('.exercise-workspace');
          if (workspace) {
            workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }, 100);
    });

    // Sincronizar confirmación de XP del servidor o caída a offline en el resumen final
    effect(() => {
      const summary = this.completedSummary();
      if (!summary) return;

      const award = this.syncQueue.lastWorkoutXpAward();
      if (award && award.workoutLogId === summary.workoutId) {
        this.clearXpSyncFallbackTimer();
        if (summary.xpStatus !== 'confirmed' || summary.awardedXp !== award.awardedXp) {
          this.completedSummary.set({
            ...summary,
            xpStatus: 'confirmed',
            awardedXp: award.awardedXp,
          });
        }
        return;
      }

      if (!this.syncQueue.isOnline() && summary.xpStatus === 'syncing') {
        this.clearXpSyncFallbackTimer();
        this.completedSummary.set({
          ...summary,
          xpStatus: 'pending',
          awardedXp: null,
        });
      }
    });

    // Sincronizar notas locales desde la sesión recuperada
    effect(() => {
      const log = this.workoutStore.activeLog();
      if (log) {
        const currentNotes = this.exerciseNotes();
        const newNotes: Record<string, string | undefined> = { ...currentNotes };
        let changed = false;

        // Cargar desde exerciseNotes si existe en la sesión persistida
        if (log.exerciseNotes) {
          Object.entries(log.exerciseNotes).forEach(([exId, val]) => {
            if (val !== newNotes[exId]) {
              newNotes[exId] = val;
              changed = true;
            }
          });
        }

        // Fallback a series para retrocompatibilidad
        log.sets.forEach(s => {
          if (s.notes !== undefined && s.notes !== null && s.notes !== newNotes[s.exerciseId]) {
            newNotes[s.exerciseId] = s.notes;
            changed = true;
          }
        });

        if (changed) {
          this.exerciseNotes.set(newNotes);
        }
      }
    }, { allowSignalWrites: true });
  }

  todayDay = computed((): RoutineDay | null => {
    const r = this.activeRoutine()?.routine;
    if (!r || !r.days || r.days.length === 0) return null;

    const forcedId = this.selectedDayId();
    if (forcedId) {
      return r.days.find(d => d.id === forcedId) ?? r.days[0];
    }

    const completed = this.completedDaysList();
    const jsDay  = new Date().getDay();
    const isoDay = jsDay === 0 ? 7 : jsDay;
    const matchCalendarDay = r.days.find(d => d.dayNumber === isoDay);

    // Si coincide con el día de hoy en el calendario y no está completado, lo usamos
    if (matchCalendarDay && !completed.includes(matchCalendarDay.id)) {
      return matchCalendarDay;
    }

    // Si no coincide o ya está completado, tomar el primer día pendiente
    const firstPending = r.days.find(d => !completed.includes(d.id));
    return firstPending ?? matchCalendarDay ?? r.days[0];
  });

  exerciseStates = computed((): ExerciseState[] => {
    const day  = this.todayDay();
    const log  = this.workoutStore.activeLog();
    if (!day) return [];

    return day.exercises.map((originalExercise, i) => {
      const sub = log?.substitutedExercises?.[originalExercise.id];
      const exercise: Exercise = sub
        ? {
            ...originalExercise,
            name: sub.name,
            catalogExerciseId: sub.catalogExerciseId,
          }
        : originalExercise;

      const completedSets = (log?.sets ?? []).filter(
        s => s.exerciseId === originalExercise.id
      );
      const workingSets = completedSets.filter(s => !s.isWarmup);
      const warmupSets = completedSets.filter(s => !!s.isWarmup);
      const isDone = workingSets.length >= (Number(exercise.sets) || 0);
      return {
        exercise,
        originalExercise,
        isSubstituted: Boolean(sub),
        completedSets,
        workingSets,
        warmupSets,
        isActive: i === this.activeExerciseIndex(),
        isDone
      };
    });
  });

  completedExercises = computed(() =>
    this.exerciseStates().filter(s => s.isDone).length
  );

  overallProgress = computed(() => {
    const states = this.exerciseStates();
    if (!states.length) return 0;
    const totalSets    = states.reduce((s, e) => s + Number(e.exercise.sets || 0), 0);
    const completedSets = states.reduce(
      (s, e) => s + Math.min(e.workingSets.length, Number(e.exercise.sets || 0)),
      0
    );
    return totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
  });

  allDone = computed(() =>
    this.exerciseStates().length > 0 &&
    this.exerciseStates().every(s => s.isDone)
  );

  hasActiveNotes = computed(() =>
    Object.values(this.exerciseNotes()).some(note => note && note.trim() !== '')
  );

  totalSets = computed(() =>
    (this.workoutStore.activeLog()?.sets ?? []).filter(s => !s.isWarmup).length
  );

  totalVolume = computed(() =>
    (this.workoutStore.activeLog()?.sets ?? [])
      .filter(s => !s.isWarmup)
      .reduce((sum, s) => sum + s.weightKg * s.repsDone, 0)
  );

  async ngOnInit(): Promise<void> {
    console.log('[TodayWorkout] ngOnInit INICIO');
    this.wakeLock.request(); // Mantiene la pantalla viva durante el entrenamiento
    
    // Si no hay perfil, esperamos a que el Signal lo tenga (reactivo)
    const profile = this.auth.profile();
    if (!profile) {
      console.log('[TodayWorkout] Esperando a que cargue el perfil...');
      const sub = toObservable(this.auth.profile).subscribe(p => {
        if (p) {
          console.log('[TodayWorkout] Perfil cargado diferido. Iniciando...');
          this.initWorkout(p.id);
          sub.unsubscribe();
        }
      });
    } else {
      this.initWorkout(profile.id);
    }
  }

  private async initWorkout(clientId: string) {
    console.log('[TodayWorkout] initWorkout para:', clientId);
    this.selectedDayId.set(this.route.snapshot.queryParams['dayId'] ?? null);

    try {
      const assigned = await this.clientRoutineSvc.getActiveRoutine(clientId);
      this.activeRoutine.set(assigned);
      console.log('[TodayWorkout] Rutina activa cargada:', assigned?.id);

      await this.workoutStore.loadHistory(clientId);
      if (!this.rankSvc.athleteRank()) {
        void this.rankSvc.load(clientId).catch(() => {});
      }

      if (assigned) {
        const completedDays = await this.clientRoutineSvc.getCompletedDays(clientId, assigned.routineId, assigned.startDate);
        this.completedDaysList.set(completedDays);

        const day = this.todayDay();
        if (day) {
          console.log('[TodayWorkout] Evaluando día:', day.id);
          const isDone = await this.workoutStore.isDayCompleted(clientId, day.id, assigned.id, assigned.startDate);
          
          if (isDone) {
            this.isDayDone.set(true);
            this.isLoading.set(false);
            console.log('[TodayWorkout] El día ya consta como completado. Mostrando pantalla de completado.');
            return; // Detener inicialización si ya está hecho
          } else {
            console.log('[TodayWorkout] Iniciando nueva sesión de entrenamiento...');
            this.workoutStore.startWorkout(
              assigned.id,
              assigned.routineId,
              clientId,
              day.id,
              assigned.startDate,
              {
                routineName: assigned.routine?.name ?? null,
                dayLabel: day.label ?? null,
                dayNumber: day.dayNumber ?? null,
              }
            );
            this.subscribeToDayCompletion(clientId, day.id);
          }
        }
      }
    } catch (err) {
      console.error('[TodayWorkout] Error crítico en inicialización:', err);
    } finally {
      this.isLoading.set(false);
      console.log('[TodayWorkout] ngOnInit FINALIZADO (loading: false)');
    }
  }

  private subscribeToDayCompletion(clientId: string, dayId: string) {
    this.completedDaysHandle = this.realtimeResilience.subscribe({
      channelName: `day-completion:${clientId}`,
      filters: [
        {
          event:  'INSERT',
          schema: 'public',
          table:  'completed_days',
          filter: `client_id=eq.${clientId}`,
        },
      ],
      onMessage: (payload) => {
        if (payload.new && (payload.new as Record<string, unknown>)['day_id'] === dayId) {
          console.log('[TodayWorkout] Realtime: día completado remotamente detectado.');
          this.isDayBlockedRemotely.set(true);
          this.haptic.trigger('heavy');
        }
      },
      onStatusChange: (status) => {
        this.realtimeStatus.set(status);
        console.log(`[TodayWorkout] Realtime status: ${status}`);
      },
    });
  }

  ngOnDestroy(): void {
    this.clearUndoTimer();
    this.clearXpSyncFallbackTimer();
    this.wakeLock.release(); // Fallback de seguridad al desmontar
    this.timer.stop();
    this.completedDaysHandle?.destroy();
  }

  isExerciseDone(state: ExerciseState): boolean {
    const actualLength = state.workingSets.length;
    const targetSets   = Number(state.exercise.sets) || 0;
    return actualLength >= targetSets;
  }

  lastSet(state: ExerciseState): SetLog | null {
    const matchingSessionSets = state.workingSets.filter(s =>
      matchesExercise(s, {
        exerciseId: state.isSubstituted ? '' : state.exercise.id,
        catalogExerciseId: state.exercise.catalogExerciseId,
        exerciseName: state.exercise.name,
      })
    );
    const sessionLast = matchingSessionSets[matchingSessionSets.length - 1];
    if (sessionLast) return sessionLast;
    // Si es la primera serie efectiva de la sesión, buscamos en el historial por catalogExerciseId con fallback
    return this.workoutStore.getLastPerformance(
      state.isSubstituted ? '' : state.exercise.id,
      state.exercise.name,
      state.exercise.catalogExerciseId
    );
  }

  getLoadHistory(exerciseId: string) {
    const state = this.exerciseStates().find(s => s.exercise.id === exerciseId);
    const exercise = state?.exercise;
    if (!exercise?.name) return [];

    const history = this.workoutStore.history();
    const result: { date: Date; maxWeight: number; setsCount: number; volume: number }[] = [];

    for (const log of history) {
      const exerciseSets = log.sets.filter(s =>
        !s.isWarmup &&
        matchesExercise(s, {
          exerciseId: exercise.id,
          catalogExerciseId: exercise.catalogExerciseId,
          exerciseName: exercise.name,
        })
      );
      if (exerciseSets.length > 0) {
        const maxWeight = Math.max(...exerciseSets.map(s => s.weightKg ?? 0));
        const volume = exerciseSets.reduce((sum, s) => sum + (s.weightKg ?? 0) * (s.repsDone ?? 0), 0);
        const dateObj = log.loggedDate instanceof Date ? log.loggedDate : new Date(log.loggedDate);
        result.push({
          date: dateObj,
          maxWeight,
          setsCount: exerciseSets.length,
          volume
        });
      }
    }
    return result.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 6);
  }

  @ViewChild(WorkoutThumbLoggerComponent) thumbLogger?: WorkoutThumbLoggerComponent;

  setActiveExercise(index: number): void {
    this.activeExerciseIndex.set(index);
    this.coachNoteExpanded.set(false);
  }

  isLongCoachNote(notes: string | undefined): boolean {
    if (!notes) return false;
    return notes.length > 90 || notes.includes('\n');
  }

  onContextTabKeydown(event: KeyboardEvent): void {
    if (
      event.key === 'ArrowRight' ||
      event.key === 'ArrowLeft' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      let nextTab: 'history' | 'notes';
      if (event.key === 'Home') {
        nextTab = 'history';
      } else if (event.key === 'End') {
        nextTab = 'notes';
      } else {
        nextTab = this.activeContextTab() === 'history' ? 'notes' : 'history';
      }
      this.activeContextTab.set(nextTab);
      const targetBtn = document.getElementById(nextTab === 'history' ? 'tab-history' : 'tab-notes');
      targetBtn?.focus();
    }
  }

  applySuggestion(suggestion: WeightSuggestion) {
    if (this.thumbLogger) {
      this.thumbLogger.applyValues(suggestion.suggestedWeight, suggestion.suggestedReps);
    }
    this.haptic.trigger('success');
  }

  onSubstituteSelected(catalogEx: CatalogExercise, state: ExerciseState): void {
    // Si eligió el mismo ejercicio original, simplemente restaurar
    if (
      state.originalExercise.catalogExerciseId &&
      catalogEx.id === state.originalExercise.catalogExerciseId
    ) {
      this.workoutStore.substituteExercise(state.originalExercise.id, null);
    } else {
      this.workoutStore.substituteExercise(state.originalExercise.id, {
        catalogExerciseId: catalogEx.id,
        name: catalogEx.name,
        originalCatalogId: state.originalExercise.catalogExerciseId ?? null,
      });
    }
    this.haptic.trigger('light');
  }

  onSubstituteRestored(state: ExerciseState): void {
    this.workoutStore.substituteExercise(state.originalExercise.id, null);
    this.haptic.trigger('light');
  }

  setsForExercise(exerciseId: string) {
    return (this.workoutStore.activeLog()?.sets ?? []).filter(s => s.exerciseId === exerciseId);
  }

  async onSetLogged(
    set: Omit<SetLog, 'id'>,
    state: ExerciseState
  ): Promise<void> {
    const exercise = state.exercise;
    const isWarmup = Boolean(set.isWarmup);
    console.log('[TodayWorkout] Recibida serie para:', exercise.name, set);
    let createdSet: SetLog | null = null;
    try {
      createdSet = await this.workoutStore.logSet({
        ...set,
        catalogExerciseId: set.catalogExerciseId ?? exercise.catalogExerciseId ?? null,
        isWarmup,
        actualRpe: set.actualRpe ?? null,
        actualRir: set.actualRir ?? null,
        substitutedFromCatalogId: state.isSubstituted
          ? (state.originalExercise.catalogExerciseId ?? null)
          : null,
        prescribedSets: set.prescribedSets ?? exercise.sets ?? null,
        prescribedReps:
          set.prescribedReps ??
          exercise.repsLabel ??
          (exercise.reps != null ? String(exercise.reps) : null),
        prescribedWeightKg: set.prescribedWeightKg ?? exercise.targetWeight ?? null,
      });
    } catch (err) {
      if (err instanceof WorkoutBlockedError) {
        this.isDayBlockedRemotely.set(true);
        // ✅ Limpieza controlada de UI y persistencia local
        localStorage.removeItem('active_workout');
        this.workoutStore.clearActiveLog();
        return;
      }
      throw err;
    }

    let startedTimer = false;
    if (!isWarmup) {
      this.haptic.trigger('success'); // Feedback físico al completar serie efectiva

      const workingCompleted = this.setsForExercise(exercise.id).filter(s => !s.isWarmup).length;
      const target = Number(exercise.sets) || 0;

      if (workingCompleted >= target) {
        this.haptic.trigger('heavy');
      }

      // El descanso se inicia en series efectivas para mantener el ritmo
      if (exercise.restSeconds > 0) {
        this.timer.start(exercise.restSeconds);
        startedTimer = true;
      }
    }

    if (createdSet) {
      this.showUndoBar({
        key: ++this.undoSeq,
        kind: 'logged',
        setId: createdSet.id,
        set: createdSet,
        startedTimer,
        label: isWarmup ? 'Calentamiento registrado' : 'Serie registrada',
        detail: `${exercise.name} · ${createdSet.weightKg} kg × ${createdSet.repsDone}`,
      });
    }

    // Telemetry
    this.telemetry.track('set_saved', {
      exercise_id: exercise.id,
      weight: set.weightKg,
      reps: set.repsDone,
      is_warmup: isWarmup,
      actual_rpe: set.actualRpe ?? null,
      actual_rir: set.actualRir ?? null,
      substituted: state.isSubstituted,
      input_method: 'quick-log'
    });
  }


  editSet(set: SetLog): void {
    console.log('[FIX-EDIT] Abriendo modal para:', set.id);
    this.editWeight.set(set.weightKg);
    this.editReps.set(set.repsDone);
    this.editingSet.set({ ...set });
    this.haptic.trigger('light');
  }

  adjustEditWeight(delta: number): void {
    const next = Math.round((this.editWeight() + delta) * 10) / 10;
    this.editWeight.set(Math.max(0, next));
    this.haptic.trigger('light');
  }

  adjustEditReps(delta: number): void {
    this.editReps.set(Math.max(1, this.editReps() + delta));
    this.haptic.trigger('light');
  }

  onSetEditorSaved(event: { set: SetLog; weightKg: number; repsDone: number }): void {
    this.editWeight.set(event.weightKg);
    this.editReps.set(event.repsDone);
    this.saveEdit(event.set);
  }

  saveEdit(originalSet: SetLog): void {
    console.log('[FIX-EDIT] Guardando cambios:', { 
      id: originalSet.id, 
      weight: this.editWeight(), 
      reps: this.editReps() 
    });
    
    this.workoutStore.updateSet(
      originalSet.id, 
      this.editWeight(), 
      this.editReps()
    );
    this.editingSet.set(null);
    this.haptic.trigger('medium');
  }

  deleteSet(set: SetLog): void {
    console.log('[TodayWorkout] Ejecutando deleteSet para ID:', set.id);
    const result = this.workoutStore.removeSet(set.id);
    this.editingSet.set(null);
    this.haptic.trigger('heavy');

    if (result) {
      this.showUndoBar({
        key: ++this.undoSeq,
        kind: 'deleted',
        setId: result.removed.id,
        set: result.removed,
        index: result.index,
        label: 'Serie eliminada',
        detail: `${result.removed.exerciseName} · ${result.removed.weightKg} kg × ${result.removed.repsDone}`,
      });
    }
  }

  undoLastSetAction(): void {
    const action = this.pendingUndo();
    this.clearUndoTimer();
    this.pendingUndo.set(null);
    if (!action) return;

    if (action.kind === 'logged') {
      this.workoutStore.removeSet(action.setId);
      if (action.startedTimer) {
        this.timer.stop();
      }
    } else {
      this.workoutStore.restoreSet(action.set, action.index);
    }

    this.haptic.trigger('light');
  }

  private showUndoBar(action: ActiveUndoAction): void {
    this.clearUndoTimer();
    this.pendingUndo.set(action);
    this.undoTimerId = setTimeout(() => {
      this.pendingUndo.set(null);
      this.undoTimerId = null;
    }, 5000);
  }

  private clearUndoTimer(): void {
    if (this.undoTimerId !== null) {
      clearTimeout(this.undoTimerId);
      this.undoTimerId = null;
    }
  }

  private clearXpSyncFallbackTimer(): void {
    if (this.xpSyncFallbackTimerId !== null) {
      clearTimeout(this.xpSyncFallbackTimerId);
      this.xpSyncFallbackTimerId = null;
    }
  }

  async completeWorkout(): Promise<void> {
    const label = this.todayDay()?.label || 'Entrenamiento';
    this.clearUndoTimer();
    this.pendingUndo.set(null);
    this.timer.stop();
    this.haptic.trigger('complete');
    
    // Antes de finalizar, para cada ejercicio que tenga una nota pero 0 series completadas,
    // registramos una serie ficticia (peso 0, reps 0) con el comentario en el store.
    // De este modo se enviará a Supabase y el coach verá la nota del ejercicio que "no le gustó" o "quiso comentar".
    const notes = this.exerciseNotes();
    const log = this.workoutStore.activeLog();
    if (log) {
      const dummySetPromises = Object.entries(notes)
        .filter(([_, note]) => note && note.trim() !== '')
        .map(async ([exId, note]) => {
          const completed = this.setsForExercise(exId);
          if (completed.length === 0) {
            const exState = this.exerciseStates().find(s => s.exercise.id === exId);
            const name = exState?.exercise.name || 'Ejercicio';
            await this.workoutStore.logSet({
              exerciseId: exId,
              catalogExerciseId: exState?.exercise.catalogExerciseId ?? null,
              exerciseName: name,
              setNumber: 1,
              weightKg: 0,
              repsDone: 0,
              completedAt: new Date(),
              notes: note,
              prescribedSets: exState?.exercise.sets ?? null,
              prescribedReps:
                exState?.exercise.repsLabel ??
                (exState?.exercise.reps != null ? String(exState.exercise.reps) : null),
              prescribedWeightKg: exState?.exercise.targetWeight ?? null,
            });
          }
        });
      await Promise.all(dummySetPromises);
    }

    // Telemetry antes del redirect
    this.telemetry.track('workout_completed', {
      label: label,
      total_sets: this.totalSets(),
      total_volume: this.totalVolume()
    });

    const summary = await this.workoutStore.completeWorkout(label);
    this.wakeLock.release(); // Liberamos batería intencionadamente

    if (summary) {
      this.completedSummary.set(summary);
      if (summary.xpStatus === 'syncing') {
        this.clearXpSyncFallbackTimer();
        this.xpSyncFallbackTimerId = setTimeout(() => {
          const cur = this.completedSummary();
          if (cur && cur.workoutId === summary.workoutId && cur.xpStatus === 'syncing') {
            this.completedSummary.set({
              ...cur,
              xpStatus: 'pending',
              awardedXp: null,
            });
          }
          this.xpSyncFallbackTimerId = null;
        }, 4500);
      }
      if (typeof window !== 'undefined') {
        const scrollToTop = () => {
          window.scrollTo({ top: 0, behavior: 'auto' });
          document.documentElement.scrollTop = 0;
          document.body.scrollTop = 0;
          let node: HTMLElement | null = document.querySelector('.workout-screen');
          while (node) {
            if (node.scrollTop > 0) {
              node.scrollTop = 0;
            }
            node = node.parentElement;
          }
          document.querySelectorAll('main, .workout-content').forEach((el) => {
            if (el.scrollTop > 0) el.scrollTop = 0;
          });
        };
        scrollToTop();
        requestAnimationFrame(scrollToTop);
        setTimeout(scrollToTop, 60);
      }
    } else {
      this.router.navigate(['/client/progress']);
    }
  }

  toggleFeeling(exerciseId: string, type: 'like' | 'dislike'): void {
    this.haptic.trigger('light');
    const currentNote = this.exerciseNotes()[exerciseId] ?? '';
    
    // Quitar cualquier prefijo de sentimiento anterior para no duplicar ni mezclar
    let cleanNote = currentNote
      .replace(/^👍 Me ha gustado:\s*/i, '')
      .replace(/^👎 No me ha gustado:\s*/i, '')
      .replace(/^👍 Me gusta:\s*/i, '')
      .replace(/^👎 No me gusta:\s*/i, '')
      .replace(/^👍\s*/, '')
      .replace(/^👎\s*/, '')
      .trim();

    let newNote = '';
    const isCurrentlyType = type === 'like' ? currentNote.startsWith('👍') : currentNote.startsWith('👎');

    if (!isCurrentlyType) {
      if (type === 'like') {
        newNote = cleanNote ? `👍 Me ha gustado: ${cleanNote}` : `👍 Me ha gustado`;
      } else {
        newNote = cleanNote ? `👎 No me ha gustado: ${cleanNote}` : `👎 No me ha gustado`;
      }
    } else {
      newNote = cleanNote; // Se deselecciona el sentimiento
    }

    this.exerciseNotes.update(notes => ({ ...notes, [exerciseId]: newNote }));
    this.workoutStore.updateExerciseNote(exerciseId, newNote);
  }

  onNoteInput(event: Event, exerciseId: string): void {
    const textarea = event.target as HTMLTextAreaElement;
    const value = textarea.value;

    this.exerciseNotes.update(notes => ({ ...notes, [exerciseId]: value }));
    this.adjustTextareaHeight(textarea);
  }

  onNoteBlur(exerciseId: string, event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value.trim();
    this.workoutStore.updateExerciseNote(exerciseId, value);
  }

  adjustTextareaHeight(el: HTMLTextAreaElement): void {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }

  clearNote(exerciseId: string): void {
    this.exerciseNotes.update(notes => {
      const updated = { ...notes };
      delete updated[exerciseId];
      return updated;
    });
    this.workoutStore.updateExerciseNote(exerciseId, '');
  }

  confirmExit(): void {
    if (this.totalSets() > 0 && !this.allDone()) {
      if (!confirm('¿Salir? El progreso de esta sesión se perderá.')) return;
    }
    this.wakeLock.release();
    this.router.navigate(['/client/dashboard']);
  }
}
