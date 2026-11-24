import { Component, Input, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { supabase } from '../../../../../core/supabase.client';
import { FcIconComponent } from '../../../../../../app/shared/components/icon/fc-icon.component';

interface SetLog {
  exercise: string;
  weight: number | null;
  reps: number;
  set_number: number;
  notes?: string | null;
}

interface SessionLog {
  id: string;
  date: string;
  dayName: string;
  routineName: string;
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
                <span class="session-routine">{{ session.routineName || 'Sesión completada' }}</span>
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
                @for (group of groupedSets(session); track group.exercise) {
                  <div class="exercise-row">
                    <span class="ex-name">{{ group.exercise }}</span>
                    <span class="ex-sets tabular-nums">{{ group.sets.length }} series</span>
                    <span class="ex-best tabular-nums">
                      {{ group.best.weight != null ? group.best.weight + ' kg' : '' }}
                      × {{ group.best.reps }}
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

    .ex-name {
      color: var(--text);
      font-weight: var(--font-weight-semibold);
      overflow-wrap: anywhere;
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
        set_logs (
          set_number,
          weight_kg,
          reps_done,
          exercise_name,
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

    const mapped: SessionLog[] = (data as any[]).map(log => ({
      id: log.id,
      date: log.logged_date,
      dayName: 'Entrenamiento',
      routineName: '',
      duration: log.duration_seconds
        ? Math.round(log.duration_seconds / 60)
        : null,
      sets: (log.set_logs ?? []).map((s: any) => ({
        exercise: s.exercise_name ?? 'Ejercicio',
        weight: s.weight_kg,
        reps: s.reps_done,
        set_number: s.set_number,
        notes: s.notes,
      })),
      expanded: false,
    }));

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
    const map = new Map<string, { exercise: string; sets: SetLog[]; best: SetLog }>();
    for (const set of session.sets) {
      if (!map.has(set.exercise)) {
        map.set(set.exercise, { exercise: set.exercise, sets: [], best: set });
      }
      const group = map.get(set.exercise)!;
      group.sets.push(set);
      if ((set.weight ?? 0) > (group.best.weight ?? 0)) {
        group.best = set;
      }
    }
    return Array.from(map.values());
  }

  hasNotes(group: { sets: SetLog[] }): boolean {
    return group.sets.some(s => !!s.notes && s.notes.trim() !== '');
  }
}
