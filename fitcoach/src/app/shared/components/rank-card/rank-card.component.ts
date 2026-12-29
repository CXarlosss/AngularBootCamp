import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RankService, DIVISIONS } from '../../../core/services/rank.service';
import { HexEmblemComponent } from '../hex-emblem/hex-emblem.component';

@Component({
  selector: 'app-rank-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, HexEmblemComponent],
  template: `
    @if (svc.rankedUp(); as label) {
      <div class="rankup-banner" role="status">
        <span class="rankup-icon font-display" aria-hidden="true">✦</span>
        <div class="rankup-text">
          <p class="rankup-title font-display">¡ASCENSO!</p>
          <p class="rankup-sub">Has alcanzado {{ label }}</p>
        </div>
      </div>
    }

    @if (svc.fullRank(); as fr) {
      <a class="rank-card fc-diagonal-shine" routerLink="/client/rank" [style.--card-accent]="fr.rank.color">
        <div
          class="rank-glow"
          aria-hidden="true"
          [style.background]="'radial-gradient(circle at 50% 0%, ' + fr.rank.color + '24, transparent 70%)'"
        ></div>

        <div class="rank-top">
          <fc-hex-emblem
            [rank]="fr.rank"
            size="md"
            [shine]="true"
            [divisionLabel]="fr.divLabel"
          />

          <div class="rank-meta">
            <div class="rank-header-row">
              <p class="rank-name font-display">{{ fr.rank.name }}</p>
              @if (fr.divLabel) {
                <span class="div-badge font-display">{{ fr.divLabel }}</span>
              } @else {
                <span class="div-badge legend font-display">Cima</span>
              }
            </div>
            <p class="rank-title">{{ fr.rank.title }}</p>

            @if (fr.hasDivisions && fr.division !== null) {
              <div class="pips" aria-hidden="true">
                @for (d of divisions; track d; let i = $index) {
                  <div
                    class="pip"
                    [class.active]="i <= fr.division"
                    [style.background]="i <= fr.division ? fr.rank.color : null"
                  ></div>
                }
              </div>
            }
          </div>
        </div>

        <div class="xp-labels tabular-nums">
          <span class="xp-cur font-display">
            @if (fr.divLabel) {
              {{ fr.pct }}% en Div. {{ fr.divLabel }}
            } @else {
              100% · Leyenda
            }
          </span>
          <span class="xp-nxt font-display">{{ svc.athleteRank()?.xpTotal | number }} XP</span>
        </div>

        <div
          class="xp-track"
          role="progressbar"
          [attr.aria-valuenow]="safePct(fr.pct)"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-label]="'Progreso en ' + svc.formatRankLabel(fr)"
        >
          <div class="xp-fill" [style.width.%]="safePct(fr.pct)"></div>
        </div>

        @if (fr.nextLabel) {
          <p class="xp-hint tabular-nums">Faltan {{ fr.xpToNext | number }} XP para {{ fr.nextLabel }}</p>
        } @else {
          <p class="xp-hint">Rango máximo permanente alcanzado</p>
        }

        <div class="xp-breakdown tabular-nums">
          <span><strong class="font-display">{{ (svc.athleteRank()?.daysXp ?? 0) / 10 | number:'1.0-0' }}</strong> sesiones</span>
          <span><strong class="font-display">{{ svc.athleteRank()?.setsXp ?? 0 | number }}</strong> series</span>
          <span><strong class="font-display">{{ (svc.athleteRank()?.progressXp ?? 0) / 50 | number:'1.0-0' }}</strong> kg</span>
        </div>
      </a>
    }
  `,
  styleUrls: ['./rank-card.component.scss'],
})
export class RankCardComponent implements OnInit {
  readonly svc = inject(RankService);
  readonly divisions = DIVISIONS;

  async ngOnInit() {
    await this.svc.load();
  }

  safePct(val: number | null | undefined): number {
    return typeof val === 'number' && Number.isFinite(val)
      ? Math.round(Math.min(100, Math.max(0, val)))
      : 0;
  }
}
