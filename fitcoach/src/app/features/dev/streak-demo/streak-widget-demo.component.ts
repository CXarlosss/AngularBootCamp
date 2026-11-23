import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
    <div style="padding: clamp(var(--space-3, 12px), 3vw, var(--space-6, 24px)); max-width: 680px; margin: 0 auto;">
      <h2 style="font-size: var(--font-size-xl, 1.25rem); color: var(--text); margin-bottom: var(--space-4, 16px);">Streak Widget Demo</h2>
      <div style="display: flex; gap: var(--touch-target-gap, 8px); margin-bottom: var(--space-6, 24px); flex-wrap: wrap; align-items: center;">
        @for (key of scenarioKeys; track key) {
          <button
            fcButton
            variant="secondary"
            size="sm"
            (click)="load(key)">
            {{ key }}
          </button>
        }
        <button
          fcButton
          variant="primary"
          size="sm"
          (click)="simulateSession()">
          + registrar sesión
        </button>
      </div>

      <app-streak-widget></app-streak-widget>
    </div>
  `
})
export class StreakWidgetDemoComponent {
  private readonly streakService = inject(StreakService);
  readonly scenarioKeys = Object.keys(STREAK_MOCK_SCENARIOS) as ScenarioKey[];

  constructor() {
    this.load('active');
  }

  load(key: ScenarioKey): void {
    const scenario = STREAK_MOCK_SCENARIOS[key];
    this.streakService.loadStreakData(scenario.state, scenario.history, scenario.currentWeek);
  }

  simulateSession(): void {
    this.streakService.registerSessionCompleted();
  }
}
