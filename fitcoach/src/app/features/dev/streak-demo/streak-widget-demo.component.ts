import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StreakWidgetComponent } from '../../../shared/components/streak-widget/streak-widget.component';
import { StreakService } from '../../../core/services/streak.service';
import { STREAK_MOCK_SCENARIOS } from '../../../core/mocks/streak-mock.data';
import { FcButtonDirective } from '../../../shared/components/button/fc-button.directive';

type ScenarioKey = keyof typeof STREAK_MOCK_SCENARIOS;

@Component({
  selector: 'app-streak-widget-demo',
  standalone: true,
  imports: [CommonModule, StreakWidgetComponent, FcButtonDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="streak-demo-page">
      <header class="streak-demo-header">
        <h1>Racha semanal</h1>
        <p>Previsualización de estados de constancia, hitos y protectores de racha</p>
      </header>

      <div class="streak-demo-controls" role="group" aria-label="Escenarios de racha">
        @for (key of scenarioKeys; track key) {
          <button
            type="button"
            fcButton
            [variant]="activeScenario() === key ? 'primary' : 'secondary'"
            size="sm"
            [attr.aria-pressed]="activeScenario() === key"
            (click)="load(key)"
          >
            {{ scenarioLabels[key] }}
          </button>
        }
        <button
          type="button"
          fcButton
          variant="primary"
          size="sm"
          (click)="simulateSession()"
        >
          + Registrar sesión
        </button>
      </div>

      <app-streak-widget></app-streak-widget>
    </div>
  `,
  styles: [`
    .streak-demo-page {
      padding: max(var(--space-4), env(safe-area-inset-top, 0px)) var(--space-4) calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-6));
      max-width: 680px;
      margin: 0 auto;
      width: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .streak-demo-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);

      h1 {
        margin: 0;
        font-size: var(--font-size-fluid-2xl);
        font-weight: var(--font-weight-extrabold);
        color: var(--text);
        line-height: var(--line-height-tight);
        letter-spacing: -0.02em;
      }

      p {
        margin: 0;
        font-size: var(--font-size-sm);
        color: var(--text-subtle);
      }
    }

    .streak-demo-controls {
      display: flex;
      gap: var(--touch-target-gap, 8px);
      flex-wrap: wrap;
      align-items: center;
    }
  `]
})
export class StreakWidgetDemoComponent {
  private readonly streakService = inject(StreakService);
  readonly scenarioKeys = Object.keys(STREAK_MOCK_SCENARIOS) as ScenarioKey[];
  readonly activeScenario = signal<ScenarioKey>('active');

  readonly scenarioLabels: Record<ScenarioKey, string> = {
    active: 'Activa',
    atRisk: 'En riesgo',
    broken: 'Rota',
    nearMilestone: 'Cerca de hito',
  };

  constructor() {
    this.load('active');
  }

  load(key: ScenarioKey): void {
    this.activeScenario.set(key);
    const scenario = STREAK_MOCK_SCENARIOS[key];
    this.streakService.loadStreakData(scenario.state, scenario.history, scenario.currentWeek);
  }

  simulateSession(): void {
    this.streakService.registerSessionCompleted();
  }
}
