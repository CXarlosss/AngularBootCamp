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
      bottom: 24px;
      left: 16px;
      right: 16px;
      max-width: 520px;
      margin: 0 auto;
      z-index: 1000;
      background: rgba(18, 22, 31, 0.96);
      backdrop-filter: blur(24px) saturate(180%);
      -webkit-backdrop-filter: blur(24px) saturate(180%);
      border: 1px solid var(--accent);
      border-radius: var(--radius-lg, 16px);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6), var(--accent-glow);
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      box-sizing: border-box;
      animation: timerSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes timerSlideUp {
      from {
        opacity: 0;
        transform: translateY(24px) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .timer-main {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .ring-container {
      position: relative;
      width: 50px;
      height: 50px;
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
      transition: stroke-dashoffset 0.25s linear;
    }

    .timer-countdown {
      position: absolute;
      font-size: 14px;
      font-weight: 800;
      color: var(--text);
      letter-spacing: -0.02em;
    }

    .timer-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .timer-label {
      font-size: 13px;
      font-weight: 700;
      color: var(--text);
      white-space: nowrap;
    }

    .timer-sub {
      font-size: var(--font-size-xs, 0.75rem);
      color: var(--text-subtle);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .timer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .timer-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      height: 38px;
      min-width: 38px;
      padding: 0 10px;
      border-radius: var(--radius-md, 12px);
      font-family: inherit;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s, transform 0.15s;
    }

    .timer-btn:active {
      transform: scale(0.95);
    }

    .timer-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .timer-btn.adjust {
      background: var(--surface-2, rgba(255, 255, 255, 0.08));
      color: var(--text-muted);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
    }

    .timer-btn.adjust:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.14);
      color: var(--text);
    }

    .timer-btn.adjust:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .timer-btn.skip {
      background: var(--accent);
      color: var(--accent-contrast);
      border: none;
      box-shadow: 0 4px 12px rgba(15, 110, 86, 0.3);
      padding: 0 12px;
    }

    .timer-btn.skip:hover {
      background: var(--accent-hover);
    }

    @media (max-width: 480px) {
      .timer-sub {
        display: none;
      }
      .rest-timer-dock {
        padding: 10px 14px;
      }
    }

    @media (max-width: 360px) {
      .rest-timer-dock {
        left: 8px;
        right: 8px;
        padding: 8px 10px;
        gap: 8px;
      }
      .timer-btn {
        padding: 0 6px;
        min-width: 32px;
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

