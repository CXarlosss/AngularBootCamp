import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RankService, DIVISIONS } from '../../../core/services/rank.service';

@Component({
  selector: 'app-rank-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    @if (svc.rankedUp(); as label) {
      <div class="rankup-banner">
        <span class="rankup-icon">⚡</span>
        <div class="rankup-text">
          <p class="rankup-title">¡ASCENSO!</p>
          <p class="rankup-sub">Has alcanzado {{ label }}</p>
        </div>
      </div>
    }

    @if (svc.fullRank(); as fr) {
      <a class="rank-card" routerLink="/client/rank">

        <div class="rank-glow"
             aria-hidden="true"
             [style.background]="'radial-gradient(circle at 50% 0%, ' + fr.rank.color + '18, transparent)'">
        </div>

        <div class="rank-top">
          <div class="rank-emblem"
               aria-hidden="true"
               [style.border-color]="fr.rank.color + '55'"
               [style.background]="fr.rank.color + '14'">
            {{ fr.rank.emoji }}
          </div>
          <div class="rank-meta">
            <div class="rank-header-row">
              <p class="rank-name">
                {{ fr.rank.name }}
              </p>
              <span class="div-badge">
                {{ fr.divLabel }}
              </span>
            </div>
            <p class="rank-title">{{ fr.rank.title }}</p>
            
            <!-- PIPS DE DIVISIÓN -->
            <div class="pips" aria-hidden="true">
              @for (d of divisions; track d; let i = $index) {
                <div class="pip"
                     [class.active]="i <= fr.division"
                     [style.background]="i <= fr.division ? fr.rank.color : null">
                </div>
              }
            </div>
          </div>
        </div>

        <div class="xp-labels tabular-nums">
          <span class="xp-cur">
            {{ fr.pct }}% en Div. {{ fr.divLabel }}
          </span>
          @if (fr.nextLabel) {
            <span class="xp-nxt">{{ svc.athleteRank()?.xpTotal | number }} XP total</span>
          }
        </div>

        <div class="xp-track" role="progressbar" [attr.aria-valuenow]="safePct(fr.pct)" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="'Progreso en división ' + fr.divLabel">
          <div class="xp-fill"
               [style.width.%]="safePct(fr.pct)"
               [style.background]="fr.rank.color">
          </div>
        </div>

        @if (fr.nextLabel) {
          <p class="xp-hint tabular-nums">Faltan {{ fr.xpToNext | number }} XP para {{ fr.nextLabel }}</p>
        } @else {
          <p class="xp-hint">Rango máximo alcanzado 👑</p>
        }

        <div class="xp-breakdown tabular-nums">
          <span>⚔️ {{ (svc.athleteRank()?.daysXp ?? 0) / 10 }} d</span>
          <span>💪 {{ svc.athleteRank()?.setsXp ?? 0 }} s</span>
          <span>📈 {{ (svc.athleteRank()?.progressXp ?? 0) / 50 }} kg</span>
        </div>

      </a>
    }
  `,
  styleUrls: ['./rank-card.component.scss']
})
export class RankCardComponent implements OnInit {
  readonly svc = inject(RankService);
  readonly divisions = DIVISIONS;

  async ngOnInit() {
    await this.svc.load();
  }

  safePct(val: number | null | undefined): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.round(Math.min(100, Math.max(0, val))) : 0;
  }
}
