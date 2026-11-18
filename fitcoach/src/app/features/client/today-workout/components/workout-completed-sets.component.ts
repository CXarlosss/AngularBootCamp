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
            Series completadas ({{ sets().length }})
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
              (click)="editSet.emit(set)"
              [attr.aria-label]="set.setNumber + ' · ' + set.weightKg + 'kg × ' + set.repsDone + ' ✓, editar serie'"
            >
              <span class="set-index">{{ set.setNumber }}</span>
              <span class="set-sep">·</span>
              <span class="set-metric tabular-nums">{{ set.weightKg }}kg × {{ set.repsDone }}</span>
              <span class="set-check">✓</span>
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .completed-sets-card {
      background: var(--surface-2, rgba(255, 255, 255, 0.03));
      border: 1px solid var(--border, rgba(255, 255, 255, 0.06));
      border-radius: var(--radius-md, 12px);
      padding: 12px 14px;
      margin: 12px 0;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
    }

    @media (max-width: 380px) {
      .completed-sets-card {
        padding: 10px;
        margin: 8px 0;
      }
      .set-chip-btn {
        padding: 6px 10px;
        font-size: 11px;
      }
    }

    .sets-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .sets-title {
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 700;
      color: var(--text-subtle);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: transparent;
      border: none;
      color: var(--accent-vibrant);
      font-family: inherit;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 600;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .toggle-btn:focus-visible {
      outline: 2px solid var(--accent);
    }

    .chips-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chips-list.collapsed {
      max-height: 40px;
      overflow: hidden;
    }

    .set-chip-btn {
      min-height: 38px;
      min-width: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 12px;
      background: var(--surface);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      border-radius: var(--radius-sm, 8px);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }

    .set-chip-btn:hover {
      background: var(--surface-hover, rgba(255, 255, 255, 0.08));
      border-color: var(--accent-vibrant);
      transform: translateY(-1px);
    }

    .set-chip-btn:active {
      transform: scale(0.96);
    }

    .set-chip-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .set-index {
      color: var(--text-subtle);
    }

    .set-sep {
      opacity: 0.4;
    }

    .set-metric {
      color: var(--text);
      font-weight: 700;
    }

    .set-check {
      color: var(--accent-vibrant);
      font-weight: 800;
    }
  `]
})
export class WorkoutCompletedSetsComponent {
  sets = input.required<SetLog[]>();
  editSet = output<SetLog>();

  isCollapsed = signal(false);

  visibleSets(): SetLog[] {
    const list = this.sets();
    if (this.isCollapsed() && list.length > 3) {
      return list.slice(-3); // show last 3
    }
    return list;
  }
}

