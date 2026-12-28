import { Component, Input, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { supabase } from '../../../../../core/supabase.client';
import { FcIconComponent } from '../../../../../../app/shared/components/icon/fc-icon.component';
import { exerciseGroupingKey } from '../../../../../core/models/exercise-catalog.model';

interface SetLog {
  exercise: string;
  catalogExerciseId?: string | null;
  weight: number | null;
  reps: number;
  set_number: number;
  isWarmup?: boolean;
  actualRpe?: number | null;
  actualRir?: number | null;
  substitutedFromCatalogId?: string | null;
  notes?: string | null;
  prescribedSets?: number | null;
  prescribedReps?: string | null;
  prescribedWeightKg?: number | null;
}

interface SessionLog {
  id: string;
  date: string;
  dayName: string;
  routineName: string;
  sessionTitle: string;
  duration: number | null;
  sets: SetLog[];
  expanded: boolean;
}

@Component({
  selector: 'app-client-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DatePipe, FcIconComponent],
  template: `
    <div class="history-container">
      @if (loading()) {
        <div class="history-skeleton" aria-busy="true" aria-label="Cargando historial">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton-session"></div>
          }
        </div>
      } @else if (!sessions().length) {
        <div class="empty-state">
          <fc-icon name="dumbbell" [size]="32" class="empty-icon" aria-hidden="true"></fc-icon>
          <p>Aún no hay sesiones registradas</p>
        </div>
      } @else {
        @for (session of sessions(); track session.id) {
          <article class="session-card">
            <button
              type="button"
              class="session-header"
              (click)="toggleSession(session)"
              [attr.aria-expanded]="session.expanded"
            >
              <div class="session-meta">
                <span class="session-date tabular-nums">
                  {{ session.date | date:'EEE d MMM' }}
                </span>
                <span class="session-routine">{{ session.sessionTitle }}</span>
              </div>
              <div class="session-right">
                @if (session.duration) {
                  <span class="duration-badge tabular-nums">
                    <fc-icon name="timer" [size]="14" aria-hidden="true"></fc-icon>
                    <span>{{ session.duration }} min</span>
                  </span>
                }
                <fc-icon
                  name="chevron-down"
                  [size]="18"
                  class="expand-icon"
                  [class.open]="session.expanded"
                  aria-hidden="true"
                ></fc-icon>
              </div>
            </button>

            @if (session.expanded) {
              <div class="sets-table">
                <div class="sets-header">
                  <span>Ejercicio</span>
                  <span>Series</span>
                  <span class="text-right">Mejor</span>
                </div>
                @for (group of groupedSets(session); track group.key) {
                  <div class="exercise-row">
                    <div class="ex-name-wrap">
                      <span class="ex-name">
                        {{ group.exercise }}
                        @if (group.hasSubstitution) {
                          <span class="ex-tag-sub">Sustituido</span>
                        }
                      </span>
                      @if (group.prescribedLabel) {
                        <span class="ex-prescribed tabular-nums">Pautado: {{ group.prescribedLabel }}</span>
                      }
                    </div>
                    <span class="ex-sets tabular-nums">
                      {{ group.workingCount }} series
                      @if (group.warmupCount > 0) {
                        <span class="ex-warmup-count">+{{ group.warmupCount }} cal.</span>
                      }
                    </span>
                    <span class="ex-best tabular-nums">
                      {{ group.best.weight != null ? group.best.weight + ' kg' : '' }}
                      × {{ group.best.reps }}
                      @if (group.bestEffortLabel) {
                        <span class="ex-effort">{{ group.bestEffortLabel }}</span>
                      }
                    </span>
                  </div>
                  @if (hasNotes(group)) {
                    <div class="exercise-notes-coach">
                      @for (set of group.sets; track set.set_number) {
                        @if (set.notes) {
                          <div class="coach-note-item">
                            <fc-icon name="message-square" [size]="14" class="note-icon" aria-hidden="true"></fc-icon>
                            <span class="note-text">{{ set.notes }}</span>
                          </div>
                        }
                      }
                    </div>
                  }
                }
              </div>
            }
          </article>
        }
      }
    </div>
  `,
  styles: [`
    .history-container {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .session-card {
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      overflow: hidden;
      background: var(--surface);
      box-shadow: var(--shadow-sm);
    }

    .session-header {
      width: 100%;
      min-height: 64px;
      border: none;
      background: transparent;
      cursor: pointer;
      text-align: left;
      font-family: inherit;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4);
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .session-header:hover {
        background: var(--surface-hover);
      }
    }

    .session-header:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: -2px;
    }

    .session-meta {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      min-width: 0;
    }

    .session-date {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-bold);
      color: var(--text);
      text-transform: capitalize;
    }

    .session-routine {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      font-weight: var(--font-weight-medium);
    }

    .session-right {
      display: flex;
      align-items: center;
      gap: var(--space-2-5);
      flex-shrink: 0;
    }

    .duration-badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-size-xs);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      padding: var(--space-1) var(--space-2-5);
      border-radius: var(--radius-full);
      font-weight: var(--font-weight-bold);
    }

    .expand-icon {
      color: var(--text-subtle);
      transition: transform var(--duration-fast) var(--ease-standard);
    }

    .expand-icon.open {
      transform: rotate(180deg);
      color: var(--accent-text);
    }

    .sets-table {
      border-top: 1px solid var(--border);
      background: var(--surface-2);
      padding: var(--space-3) var(--space-4);
    }

    .sets-header {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 68px 86px;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding-bottom: var(--space-2);
      border-bottom: 1px solid var(--border);
      margin-bottom: var(--space-2);
      font-weight: var(--font-weight-bold);
    }

    .exercise-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 68px 86px;
      gap: var(--space-2);
      align-items: center;
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--border-subtle);
      font-size: var(--font-size-sm);
    }

    .exercise-row:last-child {
      border-bottom: none;
    }

    .ex-name-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .ex-name {
      color: var(--text);
      font-weight: var(--font-weight-semibold);
      overflow-wrap: anywhere;
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }

    .ex-tag-sub {
      font-size: 10px;
      font-weight: var(--font-weight-bold);
      padding: 1px 6px;
      border-radius: var(--radius-full);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
    }

    .ex-warmup-count,
    .ex-effort {
      display: block;
      font-size: 10px;
      color: var(--text-subtle);
      font-weight: var(--font-weight-medium);
    }

    .ex-prescribed {
      font-size: 11px;
      color: var(--text-subtle);
    }

    .ex-sets {
      color: var(--text-subtle);
      font-size: var(--font-size-xs);
    }

    .ex-best {
      color: var(--accent-text);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      text-align: right;
    }

    .text-right {
      text-align: right;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-10) var(--space-4);
      color: var(--text-subtle);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
    }

    .skeleton-session {
      height: 70px;
      border-radius: var(--radius-lg);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    .exercise-notes-coach {
      padding: var(--space-2) var(--space-3);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      margin: var(--space-1) 0 var(--space-2-5);
      font-size: var(--font-size-xs);
      color: var(--text-muted);
    }

    .coach-note-item {
      display: flex;
      gap: var(--space-1-5);
      align-items: flex-start;
    }

    .note-text {
      line-height: var(--line-height-normal);
      font-style: italic;
    }

    @media (prefers-reduced-motion: reduce) {
      .expand-icon {
        transition: none;
      }
    }
  `]
})
export class ClientHistoryComponent implements OnInit {
  @Input({ required: true }) clientId!: string;

  private sb = supabase;

  loading = signal(true);
  sessions = signal<SessionLog[]>([]);

  async ngOnInit() {
    await this.loadHistory();
  }

  async loadHistory() {
    this.loading.set(true);

    const { data, error } = await this.sb
      .from('workout_logs')
      .select(`
        id,
        logged_date,
        duration_seconds,
        day_id,
        routine_name_snapshot,
        day_label_snapshot,
        day_number_snapshot,
        routine_days ( label, day_number ),
        assigned_routines ( routines ( name ) ),
        set_logs (
          set_number,
          weight_kg,
          reps_done,
          is_warmup,
          actual_rpe,
          actual_rir,
          substituted_from_catalog_id,
          exercise_name,
          catalog_exercise_id,
          prescribed_sets,
          prescribed_reps,
          prescribed_weight_kg,
          notes
        )
      `)
      .eq('client_id', this.clientId)
      .eq('completed', true)
      .order('logged_date', { ascending: false })
      .limit(30);

    if (error || !data) {
      this.loading.set(false);
      return;
    }

    const mapped: SessionLog[] = (data as any[]).map(log => {
      const routineName =
        log.routine_name_snapshot ??
        log.assigned_routines?.routines?.name ??
        '';
      const dayLabel =
        log.day_label_snapshot ??
        log.routine_days?.label ??
        '';
      const dayNumber =
        log.day_number_snapshot ??
        log.routine_days?.day_number ??
        null;

      const dayPart = dayLabel
        ? (dayNumber ? `Día ${dayNumber}: ${dayLabel}` : dayLabel)
        : (dayNumber ? `Día ${dayNumber}` : '');

      const sessionTitle =
        routineName && dayPart
          ? `${routineName} · ${dayPart}`
          : routineName || dayPart || 'Entrenamiento';

      return {
        id: log.id,
        date: log.logged_date,
        dayName: dayLabel || 'Entrenamiento',
        routineName,
        sessionTitle,
        duration: log.duration_seconds
          ? Math.round(log.duration_seconds / 60)
          : null,
        sets: (log.set_logs ?? []).map((s: any) => ({
          exercise: s.exercise_name ?? 'Ejercicio',
          catalogExerciseId: s.catalog_exercise_id ?? null,
          weight: s.weight_kg,
          reps: s.reps_done,
          set_number: s.set_number,
          isWarmup: Boolean(s.is_warmup),
          actualRpe: s.actual_rpe != null ? Number(s.actual_rpe) : null,
          actualRir: s.actual_rir != null ? Number(s.actual_rir) : null,
          substitutedFromCatalogId: s.substituted_from_catalog_id ?? null,
          notes: s.notes,
          prescribedSets: s.prescribed_sets ?? null,
          prescribedReps: s.prescribed_reps ?? null,
          prescribedWeightKg: s.prescribed_weight_kg != null ? Number(s.prescribed_weight_kg) : null,
        })),
        expanded: false,
      };
    });

    this.sessions.set(mapped);
    this.loading.set(false);
  }

  toggleSession(session: SessionLog) {
    this.sessions.update(sessions =>
      sessions.map(s =>
        s.id === session.id ? { ...s, expanded: !s.expanded } : s
      )
    );
  }

  groupedSets(session: SessionLog) {
    const map = new Map<string, {
      key: string;
      exercise: string;
      sets: SetLog[];
      best: SetLog;
      workingCount: number;
      warmupCount: number;
      hasSubstitution: boolean;
      bestEffortLabel: string;
      prescribedLabel: string;
    }>();

    for (const set of session.sets) {
      const key = exerciseGroupingKey(set.catalogExerciseId, set.exercise);
      if (!map.has(key)) {
        const parts: string[] = [];
        if (set.prescribedSets && set.prescribedReps) {
          parts.push(`${set.prescribedSets}×${set.prescribedReps}`);
        } else if (set.prescribedSets) {
          parts.push(`${set.prescribedSets} series`);
        }
        if (set.prescribedWeightKg != null && set.prescribedWeightKg > 0) {
          parts.push(`${set.prescribedWeightKg} kg`);
        }
        map.set(key, {
          key,
          exercise: set.exercise,
          sets: [],
          best: set,
          workingCount: 0,
          warmupCount: 0,
          hasSubstitution: false,
          bestEffortLabel: '',
          prescribedLabel: parts.join(' · '),
        });
      }
      const group = map.get(key)!;
      group.sets.push(set);
      if (set.isWarmup) {
        group.warmupCount++;
      } else {
        group.workingCount++;
      }
      if (set.substitutedFromCatalogId) {
        group.hasSubstitution = true;
      }
    }

    for (const group of map.values()) {
      const workingSets = group.sets.filter(s => !s.isWarmup);
      const pool = workingSets.length > 0 ? workingSets : group.sets;
      let best = pool[0];
      for (const s of pool) {
        if ((s.weight ?? 0) > (best.weight ?? 0) || ((s.weight ?? 0) === (best.weight ?? 0) && s.reps > best.reps)) {
          best = s;
        }
      }
      group.best = best;
      if (best.actualRpe != null) {
        group.bestEffortLabel = `RPE ${best.actualRpe}`;
      } else if (best.actualRir != null) {
        group.bestEffortLabel = `RIR ${best.actualRir}`;
      }
    }

    return Array.from(map.values());
  }

  hasNotes(group: { sets: SetLog[] }): boolean {
    return group.sets.some(s => !!s.notes && s.notes.trim() !== '');
  }
}
