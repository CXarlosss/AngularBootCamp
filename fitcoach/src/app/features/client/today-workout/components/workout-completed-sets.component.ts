import { Component, ChangeDetectionStrategy, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SetLog } from '../../../../core/models/workout-log.model';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-workout-completed-sets',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    @if (sets().length > 0) {
      <div class="completed-sets-card">
        <div class="sets-header">
          <span class="sets-title">
            Series completadas ({{ workingCount() }}@if (warmupCount() > 0) { · +{{ warmupCount() }} cal. })
          </span>

          @if (sets().length > 3) {
            <button
              type="button"
              class="toggle-btn"
              (click)="isCollapsed.set(!isCollapsed())"
              [attr.aria-expanded]="!isCollapsed()"
            >
              <span>{{ isCollapsed() ? 'Ver todas' : 'Contraer' }}</span>
              <fc-icon [name]="isCollapsed() ? 'chevron-down' : 'chevron-up'" [size]="14" aria-hidden="true"></fc-icon>
            </button>
          }
        </div>

        <div class="chips-list" [class.collapsed]="isCollapsed() && sets().length > 3">
          @for (set of visibleSets(); track set.id) {
            <button
              type="button"
              class="set-chip-btn"
              [class.is-warmup]="set.isWarmup"
              (click)="editSet.emit(set)"
              [attr.aria-label]="(set.isWarmup ? 'Calentamiento' : 'Serie ' + set.setNumber) + ' · ' + set.weightKg + 'kg × ' + set.repsDone + ' ✓, editar serie'"
            >
              <span class="set-index" [class.warmup-badge]="set.isWarmup">{{ set.isWarmup ? 'C' : set.setNumber }}</span>
              <span class="set-sep">·</span>
              <span class="set-metric tabular-nums">{{ set.weightKg }}kg × {{ set.repsDone }}</span>
              @if (set.actualRpe != null) {
                <span class="set-effort tabular-nums">RPE {{ set.actualRpe }}</span>
              } @else if (set.actualRir != null) {
                <span class="set-effort tabular-nums">RIR {{ set.actualRir }}</span>
              }
              <span class="set-check">✓</span>
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .completed-sets-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      margin: 0;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
    }

    @media (max-width: 380px) {
      .completed-sets-card {
        padding: var(--space-2-5);
      }
    }

    .sets-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      margin-bottom: var(--space-2);
    }

    .sets-title {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      color: var(--text-subtle);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1);
      min-height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      background: transparent;
      border: 1px solid transparent;
      color: var(--accent-text);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      padding: var(--space-2) var(--space-2-5);
      border-radius: var(--radius-sm);
    }

    .toggle-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .chips-list {
      display: flex;
      flex-wrap: wrap;
      gap: var(--touch-target-gap, 8px);
    }

    .chips-list.collapsed {
      max-height: calc(var(--touch-target-min, 44px) + var(--space-1));
      overflow: hidden;
    }

    .set-chip-btn {
      min-height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1-5);
      padding: var(--space-2) var(--space-3);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      box-sizing: border-box;
      transition: background var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
    }

    @media (hover: hover) {
      .set-chip-btn:hover {
        background: var(--surface-hover);
        border-color: var(--accent-text);
        transform: translateY(-1px);
      }
    }

    .set-chip-btn:active {
      transform: scale(0.96);
    }

    .set-chip-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .set-index {
      color: var(--text-subtle);
    }

    .set-chip-btn.is-warmup {
      border-style: dashed;
      border-color: rgba(245, 158, 11, 0.55);
      background: rgba(245, 158, 11, 0.08);
    }

    .set-index.warmup-badge {
      color: #f59e0b;
      font-weight: var(--font-weight-extrabold);
    }

    .set-effort {
      font-size: 10px;
      font-weight: var(--font-weight-bold);
      padding: 1px 5px;
      border-radius: var(--radius-full);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
    }

    .set-sep {
      color: var(--text-subtle);
    }

    .set-metric {
      color: var(--text);
      font-weight: var(--font-weight-bold);
    }

    .set-check {
      color: var(--accent-text);
      font-weight: var(--font-weight-extrabold);
    }

    @media (prefers-reduced-motion: reduce) {
      .set-chip-btn {
        transition: none !important;
      }
    }
  `]
})
export class WorkoutCompletedSetsComponent {
  sets = input.required<SetLog[]>();
  editSet = output<SetLog>();

  isCollapsed = signal(false);

  workingCount(): number {
    return this.sets().filter(s => !s.isWarmup).length;
  }

  warmupCount(): number {
    return this.sets().filter(s => !!s.isWarmup).length;
  }

  visibleSets(): SetLog[] {
    const list = this.sets();
    if (this.isCollapsed() && list.length > 3) {
      return list.slice(-3); // show last 3
    }
    return list;
  }
}

