import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RankService, RANKS, DIVISIONS, RankDef } from '../../../core/services/rank.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProgressStore } from '../../../state/progress.store';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { HexEmblemComponent } from '../../../shared/components/hex-emblem/hex-emblem.component';
import { CosmeticCatalogItem } from '../../../core/progression/progression.models';

@Component({
  selector: 'app-rank-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent, HexEmblemComponent],
  template: `
    <div class="rank-page">
      <header class="rank-header">
        <button
          type="button"
          class="btn-back"
          aria-label="Volver al inicio"
          (click)="router.navigate(['/client/dashboard'])"
        >
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </button>
        <div class="header-titles">
          <h1 class="font-display">Carrera</h1>
          <p class="header-sub">8 rangos, divisiones y recompensas permanentes</p>
        </div>
        @if (svc.isOfflineSnapshot()) {
          <span class="offline-pill" role="status">Offline</span>
        }
      </header>

      @if (svc.athleteRank(); as rank) {
        @if (svc.fullRank(); as fr) {
          <div class="scroll-container">
            <!-- Hero del Rango Actual -->
            <section
              class="rank-hero fc-diagonal-shine"
              [style.--hero-accent]="fr.rank.color"
              [style.--hero-dark]="fr.rank.darkColor"
              aria-label="Rango actual del atleta"
            >
              <div class="hero-content">
                <fc-hex-emblem
                  [rank]="fr.rank"
                  size="lg"
                  [floating]="true"
                  [shine]="true"
                  [divisionLabel]="fr.divLabel"
                />

                <div class="hero-text">
                  <div class="hero-title-row">
                    <h2 class="font-display">{{ svc.formatRankLabel(fr) }}</h2>
                    <span class="hero-xp-pill font-display tabular-nums">
                      {{ rank.xpTotal | number }} XP
                    </span>
                  </div>
                  <p class="hero-title font-display">{{ fr.rank.title }}</p>
                  <p class="hero-quote">{{ fr.rank.quote }}</p>

                  @if (fr.hasDivisions && fr.division !== null) {
                    <div class="hero-div-pips" aria-hidden="true">
                      @for (d of divisions; track d; let di = $index) {
                        <span
                          class="hero-div-pip font-display"
                          [class.filled]="di <= fr.division"
                          [class.current]="di === fr.division"
                        >
                          {{ d }}
                        </span>
                      }
                    </div>
                  } @else {
                    <span class="legend-tag font-display">Sin divisiones · Cima alcanzada</span>
                  }
                </div>
              </div>

              <div class="hero-progress">
                <div class="xp-labels">
                  @if (fr.divLabel) {
                    <span class="tabular-nums">{{ fr.pct }}% en División {{ fr.divLabel }}</span>
                  } @else {
                    <span class="tabular-nums">100% · Rango Leyenda</span>
                  }

                  @if (fr.nextLabel) {
                    <span class="xp-next font-display tabular-nums">
                      {{ fr.xpToNext | number }} XP para {{ fr.nextLabel }}
                    </span>
                  } @else {
                    <span class="xp-next font-display">Rango máximo permanente</span>
                  }
                </div>
                <div
                  class="xp-track"
                  role="progressbar"
                  [attr.aria-valuenow]="safePct(fr.pct)"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  [attr.aria-label]="'Progreso en ' + svc.formatRankLabel(fr) + ': ' + safePct(fr.pct) + '%'"
                >
                  <div class="xp-fill" [style.width.%]="safePct(fr.pct)"></div>
                </div>
              </div>

              <div class="stats-grid">
                <div class="stat-card">
                  <span class="stat-val font-display tabular-nums">{{ rank.daysXp / 10 | number:'1.0-0' }}</span>
                  <span class="stat-lbl">Entrenos</span>
                </div>
                <div class="stat-card">
                  <span class="stat-val font-display tabular-nums">{{ rank.setsXp | number }}</span>
                  <span class="stat-lbl">Series</span>
                </div>
                <div class="stat-card">
                  <span class="stat-val font-display tabular-nums">
                    @if (store.loading()) {
                      —
                    } @else if (store.weightImprovedDisplay() === null) {
                      0
                    } @else {
                      {{ store.weightImprovedDisplay() }}
                    }
                  </span>
                  <span class="stat-lbl">Kg Mejora</span>
                </div>
              </div>
            </section>

            <!-- Rejilla de los 8 Rangos -->
            <section class="career-section" aria-labelledby="career-grid-heading">
              <div class="section-header-row">
                <h2 id="career-grid-heading" class="section-heading font-display">
                  Rejilla de Rangos
                </h2>
                <span class="section-counter font-display tabular-nums">
                  {{ fr.rank.level + 1 }} / {{ allRanks.length }}
                </span>
              </div>

              <div class="career-grid" role="list" aria-label="Los 8 rangos de carrera">
                @for (r of allRanks; track r.id) {
                  <article
                    role="listitem"
                    class="rank-tile"
                    [class.is-active]="r.level === fr.rank.level"
                    [class.is-done]="r.level < fr.rank.level"
                    [class.is-locked]="r.level > fr.rank.level"
                    [class.fc-diagonal-shine]="r.level === fr.rank.level"
                    [style.--tile-accent]="r.color"
                    [style.--tile-dark]="r.darkColor"
                    [attr.aria-current]="r.level === fr.rank.level ? 'step' : null"
                  >
                    <div class="tile-top">
                      <span class="tile-xp font-display tabular-nums">
                        {{ r.xpStart | number }} XP
                      </span>
                      @if (r.level < fr.rank.level) {
                        <span class="status-pill done">Completado</span>
                      } @else if (r.level === fr.rank.level) {
                        <span class="status-pill current font-display">
                          {{ fr.divLabel ? 'Div. ' + fr.divLabel : 'Actual' }}
                        </span>
                      } @else if (auth.isCoach()) {
                        <span class="status-pill preview">Vista previa</span>
                      } @else {
                        <span class="status-pill locked">Bloqueado</span>
                      }
                    </div>

                    <div class="tile-emblem-wrap">
                      <fc-hex-emblem
                        [rank]="r"
                        size="md"
                        [locked]="r.level > fr.rank.level"
                        [shine]="r.level === fr.rank.level"
                        [divisionLabel]="r.level === fr.rank.level ? fr.divLabel : null"
                      />
                    </div>

                    <div class="tile-identity">
                      <h3 class="tile-name font-display">{{ r.name }}</h3>
                      @if (r.hasDivisions) {
                        <div class="tile-pips" aria-hidden="true">
                          @for (d of divisions; track d; let di = $index) {
                            <span
                              class="tile-pip"
                              [class.filled]="isDivisionReached(r, di, fr.rank.level, fr.division)"
                            ></span>
                          }
                        </div>
                      } @else {
                        <span class="tile-no-div">Sin divisiones</span>
                      }
                    </div>

                    <ul class="tile-rewards" [attr.aria-label]="'Recompensas de ' + r.name">
                      @for (reward of rewardsForRank(r.level); track reward.id) {
                        <li
                          class="reward-row"
                          [class.unlocked]="isRewardUnlocked(reward, rank.xpTotal)"
                        >
                          <span class="reward-div font-display">
                            {{ rewardDivisionTag(reward) }}
                          </span>
                          <span class="reward-name">{{ reward.name }}</span>
                          <span class="reward-state" aria-hidden="true">
                            @if (isRewardUnlocked(reward, rank.xpTotal)) {
                              <fc-icon name="check" [size]="12"></fc-icon>
                            } @else {
                              <fc-icon name="lock" [size]="12"></fc-icon>
                            }
                          </span>
                        </li>
                      }
                    </ul>
                  </article>
                }
              </div>
            </section>

            <!-- Cómo ganar XP -->
            <section class="guide-section" aria-labelledby="guide-heading">
              <h2 id="guide-heading" class="section-heading font-display">Cómo Ganar XP</h2>
              <div class="guide-grid">
                <div class="guide-item">
                  <span class="guide-icon" aria-hidden="true">
                    <fc-icon name="calendar" [size]="20"></fc-icon>
                  </span>
                  <div class="guide-text">
                    <p class="font-display tabular-nums">+10 XP por sesión</p>
                    <span>Por cada entrenamiento finalizado con series válidas</span>
                  </div>
                </div>
                <div class="guide-item">
                  <span class="guide-icon" aria-hidden="true">
                    <fc-icon name="dumbbell" [size]="20"></fc-icon>
                  </span>
                  <div class="guide-text">
                    <p class="font-display tabular-nums">+1 XP por serie</p>
                    <span>Por cada serie de trabajo registrada (excluye calentamiento)</span>
                  </div>
                </div>
                <div class="guide-item">
                  <span class="guide-icon" aria-hidden="true">
                    <fc-icon name="trending-up" [size]="20"></fc-icon>
                  </span>
                  <div class="guide-text">
                    <p class="font-display tabular-nums">+50 XP por mejora</p>
                    <span>Por cada kg mejorado sobre tu última sesión</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        }
      } @else {
        <div class="scroll-container" aria-busy="true" aria-label="Cargando carrera del atleta">
          <div class="rank-skeleton-hero"></div>
          <div class="career-grid">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="rank-skeleton-tile"></div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styleUrls: ['./rank-page.component.scss'],
})
export class RankPageComponent implements OnInit {
  readonly svc = inject(RankService);
  readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly store = inject(ProgressStore);

  readonly allRanks = RANKS;
  readonly divisions = DIVISIONS;

  private readonly rewardsCache = new Map<number, readonly CosmeticCatalogItem[]>();

  safePct(val: number | null | undefined): number {
    return typeof val === 'number' && Number.isFinite(val)
      ? Math.round(Math.min(100, Math.max(0, val)))
      : 0;
  }

  rewardsForRank(rankLevel: number): readonly CosmeticCatalogItem[] {
    let list = this.rewardsCache.get(rankLevel);
    if (!list) {
      list = this.svc.getRewardsForRank(rankLevel);
      this.rewardsCache.set(rankLevel, list);
    }
    return list;
  }

  rewardDivisionTag(reward: CosmeticCatalogItem): string {
    if (reward.requiredDivision !== null) {
      return DIVISIONS[reward.requiredDivision] ?? '';
    }
    return reward.slot === 'title' ? 'TÍT' : '♛';
  }

  isRewardUnlocked(reward: CosmeticCatalogItem, xpTotal: number): boolean {
    if (this.auth.isCoach()) return true;
    return reward.requiredXp !== null && xpTotal >= reward.requiredXp;
  }

  isDivisionReached(
    rank: RankDef,
    divisionIndex: number,
    currentRankLevel: number,
    currentDivision: number | null
  ): boolean {
    if (rank.level < currentRankLevel) return true;
    if (rank.level > currentRankLevel) return false;
    return currentDivision !== null && divisionIndex <= currentDivision;
  }

  async ngOnInit() {
    await this.svc.load();
    const myId = this.auth.user()?.id;
    if (myId) {
      await this.store.loadWeightImproved(myId);
    }
  }
}
