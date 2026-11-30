// src/app/features/gamification/components/mission-card/mission-card.component.ts
import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Mission } from '../../services/mission-engine.service';

@Component({
  selector: 'app-mission-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <article
      class="mission-card"
      [class.completed]="mission().isCompleted"
      [class.claimed]="mission().isClaimed"
    >
      <div class="mission-header">
        <span class="mission-icon" aria-hidden="true">{{ mission().icon }}</span>
        <div class="mission-info">
          <h4 class="mission-title">{{ mission().title }}</h4>
          <span class="mission-difficulty" [class]="'diff-' + mission().difficulty">
            {{ difficultyLabel() }}
          </span>
        </div>
        <span class="xp-reward tabular-nums">+{{ mission().xpReward }} XP</span>
      </div>

      <p class="mission-desc">{{ mission().description }}</p>

      <!-- Barra de progreso accesible -->
      <div class="progress-wrap">
        <div
          class="progress-container"
          role="progressbar"
          [attr.aria-valuenow]="mission().progressPct"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-label]="mission().title + ': ' + mission().currentValue + ' de ' + mission().targetValue"
        >
          <div class="progress-bar" [style.width.%]="mission().progressPct"></div>
        </div>
        <span class="progress-text tabular-nums">
          {{ mission().currentValue }} / {{ mission().targetValue }}
        </span>
      </div>

      <!-- Acción -->
      @if (mission().isCompleted && !mission().isClaimed) {
        <button
          type="button"
          class="claim-btn"
          (click)="onClaim.emit(mission().id)"
        >
          Reclamar recompensa
        </button>
      } @else if (mission().isClaimed) {
        <span class="claimed-badge">✓ Reclamado</span>
      }
    </article>
  `,
  styles: [`
    .mission-card {
      background: var(--surface);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-sm);
      margin-bottom: var(--space-3);
    }

    .mission-card.completed {
      border-color: var(--accent-text);
    }

    .mission-card.claimed {
      background: var(--surface-2);
    }

    .mission-header {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      margin-bottom: var(--space-2-5);
    }

    .mission-icon {
      font-size: var(--font-size-2xl);
      flex-shrink: 0;
    }

    .mission-info {
      flex: 1;
      min-width: 0;
    }

    .mission-title {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .mission-difficulty {
      display: inline-block;
      font-size: var(--font-size-xs);
      padding: var(--space-0-5) var(--space-2);
      border-radius: var(--radius-full);
      font-weight: var(--font-weight-bold);
    }

    .diff-1 {
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
    }

    .diff-2 {
      background: var(--badge-warning-bg);
      color: var(--badge-warning-text);
    }

    .diff-3 {
      background: var(--badge-danger-bg);
      color: var(--badge-danger-text);
    }

    .xp-reward {
      background: var(--badge-warning-bg);
      color: var(--badge-warning-text);
      padding: var(--space-1) var(--space-2-5);
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      white-space: nowrap;
      flex-shrink: 0;
    }

    .mission-desc {
      color: var(--text-subtle);
      font-size: var(--font-size-sm);
      margin: 0 0 var(--space-3);
      line-height: var(--line-height-normal);
    }

    .progress-wrap {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .progress-container {
      flex: 1;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      height: 10px;
      overflow: hidden;
    }

    .progress-bar {
      background: var(--accent);
      height: 100%;
      border-radius: var(--radius-full);
      transition: width var(--duration-slow) var(--ease-out);
    }

    .progress-text {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      color: var(--text-muted);
      white-space: nowrap;
    }

    .claim-btn {
      width: 100%;
      min-height: var(--touch-target-min, 44px);
      margin-top: var(--space-3);
      padding: var(--space-3) var(--space-4);
      background: var(--accent);
      color: var(--accent-contrast);
      border: none;
      border-radius: var(--radius-md);
      font-family: inherit;
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-base);
      cursor: pointer;
    }

    .claim-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .claimed-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      margin-top: var(--space-3);
      padding: var(--space-2);
      border-radius: var(--radius-md);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      box-sizing: border-box;
    }

    @media (prefers-reduced-motion: reduce) {
      .progress-bar {
        transition: none;
      }
    }
  `]
})
export class MissionCardComponent {
  readonly mission = input.required<Mission>();
  readonly onClaim = output<string>();

  protected difficultyLabel(): string {
    const labels = ['', 'Fácil', 'Media', 'Difícil'];
    return labels[this.mission().difficulty] || '';
  }
}
