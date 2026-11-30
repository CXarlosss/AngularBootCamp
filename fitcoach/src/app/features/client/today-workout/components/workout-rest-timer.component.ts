import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RestTimerService } from '../../../../core/services/rest-timer.service';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-workout-rest-timer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    @if (timer.isRunning()) {
      <aside class="rest-timer-dock" role="region" aria-label="Temporizador de descanso">
        <!-- Notificación discreta de accesibilidad para hitos -->
        <div class="sr-only" aria-live="polite" aria-atomic="true">
          {{ milestoneAnnouncement() }}
        </div>

        <div class="timer-main">
          <!-- Anillo circular compacto -->
          <div class="ring-container">
            <svg viewBox="0 0 44 44" class="timer-svg" aria-hidden="true">
              <circle
                cx="22" cy="22" r="19"
                fill="none"
                stroke="var(--border, rgba(255,255,255,0.08))"
                stroke-width="3"
              />
              <circle
                cx="22" cy="22" r="19"
                fill="none"
                stroke="var(--accent-vibrant)"
                stroke-width="3"
                [attr.stroke-dasharray]="circumference"
                [attr.stroke-dashoffset]="dashOffset()"
                stroke-linecap="round"
                transform="rotate(-90 22 22)"
                class="timer-progress-circle"
              />
            </svg>
            <div class="timer-countdown tabular-nums">
              {{ timer.remaining() }}s
            </div>
          </div>

          <div class="timer-info">
            <span class="timer-label">Tiempo de descanso</span>
            <span class="timer-sub">Prepárate para la siguiente serie</span>
          </div>
        </div>

        <!-- Controles rápidos (±15s, saltar) -->
        <div class="timer-actions">
          <button
            type="button"
            class="timer-btn adjust"
            (click)="timer.adjust(-15)"
            [disabled]="timer.remaining() <= 15"
            aria-label="Restar 15 segundos de descanso"
          >
            -15s
          </button>
          <button
            type="button"
            class="timer-btn adjust"
            (click)="timer.adjust(15)"
            aria-label="Añadir 15 segundos de descanso"
          >
            +15s
          </button>
          <button
            type="button"
            class="timer-btn skip"
            (click)="timer.skip()"
            aria-label="Saltar descanso y continuar"
          >
            <fc-icon name="rotate-ccw" [size]="14" aria-hidden="true"></fc-icon>
            <span>Saltar</span>
          </button>
        </div>
      </aside>
    }
  `,
  styles: [`
    .rest-timer-dock {
      position: fixed;
      bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-3));
      left: var(--space-3);
      right: var(--space-3);
      max-width: 520px;
      margin: 0 auto;
      z-index: 60;
      background: var(--glass-surface);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      border: 1px solid var(--accent-text);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg), var(--accent-glow);
      padding: var(--space-3) var(--space-4);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
      box-sizing: border-box;
      animation: timerSlideUp var(--duration-slow) var(--ease-out);
    }

    @media (min-width: 768px) {
      .rest-timer-dock {
        bottom: var(--space-6);
        left: calc(240px + var(--space-4));
        right: var(--space-4);
      }
    }

    @keyframes timerSlideUp {
      from {
        opacity: 0;
        transform: translateY(20px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .timer-main {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-width: 0;
    }

    .ring-container {
      position: relative;
      width: 48px;
      height: 48px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .timer-svg {
      width: 100%;
      height: 100%;
    }

    .timer-progress-circle {
      transition: stroke-dashoffset var(--duration-normal) linear;
    }

    .timer-countdown {
      position: absolute;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
      letter-spacing: -0.02em;
    }

    .timer-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-0-5);
      min-width: 0;
    }

    .timer-label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text);
      white-space: nowrap;
    }

    .timer-sub {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .timer-actions {
      display: flex;
      align-items: center;
      gap: var(--touch-target-gap, 8px);
      flex-shrink: 0;
    }

    .timer-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1);
      min-height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      padding: 0 var(--space-2-5);
      border-radius: var(--radius-md);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
      box-sizing: border-box;
      transition: background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
    }

    .timer-btn:active:not(:disabled) {
      transform: scale(0.95);
    }

    .timer-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .timer-btn.adjust {
      background: var(--surface-2);
      color: var(--text-muted);
      border: 1px solid var(--border);
    }

    @media (hover: hover) {
      .timer-btn.adjust:hover:not(:disabled) {
        background: var(--surface-hover);
        color: var(--text);
      }
      .timer-btn.skip:hover {
        background: var(--accent-hover);
      }
    }

    .timer-btn.adjust:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .timer-btn.skip {
      background: var(--accent);
      color: var(--accent-contrast);
      border: none;
      box-shadow: var(--shadow-sm);
      padding: 0 var(--space-3);
    }

    @media (max-width: 480px) {
      .timer-sub {
        display: none;
      }
      .rest-timer-dock {
        padding: var(--space-2-5) var(--space-3);
      }
    }

    @media (max-width: 360px) {
      .rest-timer-dock {
        left: var(--space-2);
        right: var(--space-2);
        padding: var(--space-2);
        gap: var(--space-2);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .rest-timer-dock,
      .timer-progress-circle,
      .timer-btn {
        animation: none !important;
        transition: none !important;
      }
    }
  `]
})
export class WorkoutRestTimerComponent {
  timer = inject(RestTimerService);

  readonly circumference = 2 * Math.PI * 19; // ~119.38

  dashOffset = computed(() => {
    const progress = this.timer.progress();
    return this.circumference - (progress / 100) * this.circumference;
  });

  milestoneAnnouncement = computed(() => {
    const rem = this.timer.remaining();
    if (rem === 30) return 'Quedan 30 segundos de descanso';
    if (rem === 10) return 'Quedan 10 segundos de descanso';
    if (rem === 0 && this.timer.isRunning()) return 'Descanso terminado, ¡a por la siguiente serie!';
    return '';
  });
}

