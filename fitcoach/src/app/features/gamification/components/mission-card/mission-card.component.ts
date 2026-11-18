// src/app/features/gamification/components/mission-card/mission-card.component.ts
import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Mission } from '../../services/mission-engine.service';

@Component({
  selector: 'app-mission-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mission-card" [class.completed]="mission().isCompleted" [class.claimed]="mission().isClaimed">
      <div class="mission-header">
        <span class="mission-icon">{{ mission().icon }}</span>
        <div class="mission-info">
          <h4 class="mission-title">{{ mission().title }}</h4>
          <span class="mission-difficulty" [class]="'diff-' + mission().difficulty">
            {{ difficultyLabel() }}
          </span>
        </div>
        <span class="xp-reward">+{{ mission().xpReward }} XP</span>
      </div>
      
      <p class="mission-desc">{{ mission().description }}</p>
      
      <!-- Progress bar -->
      <div class="progress-container">
        <div class="progress-bar" [style.width.%]="mission().progressPct"></div>
        <span class="progress-text">
          {{ mission().currentValue }} / {{ mission().targetValue }}
        </span>
      </div>
      
      <!-- Action -->
      @if (mission().isCompleted && !mission().isClaimed) {
        <button class="claim-btn" (click)="onClaim.emit(mission().id)">
          Reclamar recompensa
        </button>
      } @else if (mission().isClaimed) {
        <span class="claimed-badge">✓ Reclamado</span>
      }
    </div>
  `,
  styles: [`
    .mission-card {
      background: var(--surface, #1e1e2e);
      border-radius: var(--radius-lg, 16px);
      padding: 16px;
      border: 1px solid var(--border);
      transition: all 0.2s;
      margin-bottom: 12px;
    }
    .mission-card.completed { border-color: var(--accent-text, #059669); }
    .mission-card.claimed { opacity: 0.6; }
    
    .mission-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 10px;
    }
    .mission-icon { font-size: 28px; }
    .mission-info { flex: 1; }
    .mission-title { margin: 0; font-size: 15px; color: var(--text); }
    .mission-difficulty {
      font-size: var(--font-size-xs, 0.75rem);
      padding: 2px 8px;
      border-radius: var(--radius-full, 9999px);
      font-weight: 600;
    }
    .diff-1 { background: var(--accent-subtle, rgba(16, 185, 129, 0.12)); color: var(--accent-text, #10B981); }
    .diff-2 { background: rgba(217, 119, 6, 0.12); color: var(--warning, #d97706); }
    .diff-3 { background: rgba(185, 28, 28, 0.12); color: var(--danger, #dc2626); }
    
    .xp-reward {
      background: rgba(251, 191, 36, 0.15);
      color: #d97706;
      padding: 6px 12px;
      border-radius: var(--radius-full, 20px);
      font-size: 13px;
      font-weight: 700;
    }
    
    .mission-desc { color: var(--text-muted, #94a3b8); font-size: 13px; margin: 0 0 12px 0; }
    
    .progress-container {
      background: var(--surface-2);
      border-radius: var(--radius-sm, 10px);
      height: 28px;
      position: relative;
      overflow: hidden;
    }
    .progress-bar {
      background: linear-gradient(90deg, var(--accent, #0F6E56), var(--accent-text, #10B981));
      height: 100%;
      border-radius: var(--radius-sm, 10px);
      transition: width 0.5s ease;
    }
    .progress-text {
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      font-size: 12px;
      font-weight: 600;
      color: var(--text);
      text-shadow: 0 1px 2px rgba(0,0,0,0.5);
    }
    
    .claim-btn {
      width: 100%;
      margin-top: 12px;
      padding: 12px;
      background: #ffc107;
      color: #1a1a2e;
      border: none;
      border-radius: 10px;
      font-weight: 700;
      font-size: 14px;
      cursor: pointer;
      transition: transform 0.1s;
    }
    .claim-btn:active { transform: scale(0.98); }
    
    .claimed-badge {
      display: block;
      text-align: center;
      margin-top: 12px;
      color: var(--accent-text, #10B981);
      font-size: 13px;
      font-weight: 600;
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
