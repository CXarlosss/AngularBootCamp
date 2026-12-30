import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

export interface PendingSetUndo {
  key: number;
  kind: 'logged' | 'deleted';
  setId: string;
  label: string;
  detail: string;
}

@Component({
  selector: 'fc-workout-undo-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    @for (item of activeItems(); track item.key) {
      <aside
        class="undo-dock"
        [class.raised]="raiseAboveTimerSig()"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <div class="undo-copy">
          <span class="undo-title">{{ item.label }}</span>
          <span class="undo-detail tabular-nums">{{ item.detail }}</span>
        </div>

        <button
          type="button"
          class="undo-btn"
          (click)="undone.emit()"
          aria-label="Deshacer última acción de serie"
        >
          <fc-icon name="rotate-ccw" [size]="14" aria-hidden="true"></fc-icon>
          <span>Deshacer</span>
        </button>

        <div class="undo-progress" aria-hidden="true"></div>
      </aside>
    }
  `,
  styles: [`
    .undo-dock {
      position: fixed;
      left: var(--space-3, 12px);
      right: var(--space-3, 12px);
      bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + 74px);
      max-width: 520px;
      margin: 0 auto;
      z-index: 75;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3, 12px);
      padding: 10px 12px 12px 14px;
      background: var(--surface, #18181B);
      color: var(--text, #F8FAFC);
      border: 1px solid var(--border, #334155);
      border-radius: var(--radius-md, 14px);
      box-shadow: var(--shadow-lg);
      overflow: hidden;
      box-sizing: border-box;
      animation: undoSlideIn 180ms ease-out;
    }

    .undo-dock.raised {
      bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + 158px);
    }

    @media (min-width: 768px) {
      .undo-dock {
        left: calc(240px + var(--space-4, 16px));
        right: var(--space-4, 16px);
        bottom: 84px;
      }
      .undo-dock.raised {
        bottom: 164px;
      }
    }

    .undo-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .undo-title {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text);
      line-height: 1.2;
    }

    .undo-detail {
      font-family: var(--font-sans);
      font-size: 0.76rem;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .undo-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
      min-height: 36px;
      padding: 0 12px;
      border-radius: var(--radius-sm, 8px);
      border: 1px solid var(--accent-text, #10B981);
      background: var(--accent, #10B981);
      color: var(--accent-contrast, #09090B);
      font-family: var(--font-sans);
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      cursor: pointer;
    }

    .undo-btn:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #22D3EE);
      outline-offset: 2px;
    }

    .undo-progress {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3px;
      background: var(--accent-vibrant, #10B981);
      transform-origin: left center;
      animation: undoCountdown 5000ms linear forwards;
    }

    @keyframes undoSlideIn {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    @keyframes undoCountdown {
      from { transform: scaleX(1); }
      to   { transform: scaleX(0); }
    }

    @media (prefers-reduced-motion: reduce) {
      .undo-dock,
      .undo-progress {
        animation: none !important;
      }
    }
  `],
})
export class WorkoutUndoBarComponent {
  readonly actionSig = signal<PendingSetUndo | null>(null);
  readonly raiseAboveTimerSig = signal<boolean>(false);

  @Input() set action(value: PendingSetUndo | null) {
    this.actionSig.set(value);
  }

  @Input() set raiseAboveTimer(value: boolean) {
    this.raiseAboveTimerSig.set(Boolean(value));
  }

  @Output() readonly undone = new EventEmitter<void>();

  readonly activeItems = computed(() => {
    const a = this.actionSig();
    return a ? [a] : [];
  });
}
