import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RankService, RANKS, DIVISIONS } from '../../../core/services/rank.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProgressStore } from '../../../state/progress.store';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-rank-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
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
          <h1>Camino al Olimpo</h1>
          <p class="header-sub">Divisiones, experiencia y progreso atlético</p>
        </div>
      </header>

      @if (svc.athleteRank(); as rank) {
        @if (svc.fullRank(); as fr) {
          <div class="scroll-container">
            <!-- Hero Section -->
            <section class="rank-hero" aria-label="Rango actual del atleta">
              <div class="hero-content">
                <div class="hero-emblem" aria-hidden="true">
                  {{ fr.rank.emoji }}
                </div>
                <div class="hero-text">
                  <div class="hero-title-row">
                    <h2>{{ fr.rank.name }} {{ fr.divLabel }}</h2>
                    <span class="hero-xp-pill tabular-nums">{{ rank.xpTotal | number }} XP</span>
                  </div>
                  <p class="hero-title">{{ fr.rank.title }}</p>
                  <p class="hero-quote">{{ fr.rank.quote }}</p>
                </div>
              </div>

              <div class="hero-progress">
                <div class="xp-labels">
                  <span class="tabular-nums">{{ fr.pct }}% en División {{ fr.divLabel }}</span>
                  @if (fr.nextLabel) {
                    <span class="xp-next tabular-nums">{{ fr.xpToNext | number }} XP para {{ fr.nextLabel }}</span>
                  } @else {
                    <span class="xp-next">Rango máximo alcanzado</span>
                  }
                </div>
                <div
                  class="xp-track"
                  role="progressbar"
                  [attr.aria-valuenow]="safePct(fr.pct)"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  [attr.aria-label]="'Progreso en ' + fr.rank.name + ' División ' + fr.divLabel + ': ' + safePct(fr.pct) + '%'"
                >
                  <div class="xp-fill" [style.width.%]="safePct(fr.pct)"></div>
                </div>
              </div>

              <div class="stats-grid">
                <div class="stat-card">
                  <span class="stat-val tabular-nums">{{ rank.daysXp / 10 | number:'1.0-0' }}</span>
                  <span class="stat-lbl">Entrenos</span>
                </div>
                <div class="stat-card">
                  <span class="stat-val tabular-nums">{{ rank.setsXp | number }}</span>
                  <span class="stat-lbl">Series</span>
                </div>
                <div class="stat-card">
                  <span class="stat-val tabular-nums">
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

            <div class="rank-body-grid">
              <!-- Ladder Section -->
              <section class="ladder-section" aria-labelledby="ladder-heading">
                <h2 id="ladder-heading" class="section-heading">Los 6 Rangos del Atleta</h2>
                <div class="ladder">
                  @for (r of allRanks; track r.level) {
                    <div
                      class="rung"
                      [class.active]="r.level === fr.rank.level"
                      [class.done]="r.level < fr.rank.level"
                      [class.locked]="r.level > fr.rank.level"
                    >
                      <div class="rung-emblem" aria-hidden="true">
                        {{ r.emoji }}
                      </div>
                      <div class="rung-info">
                        <p class="rung-name">{{ r.name }}</p>
                        <p class="rung-subtitle">{{ r.title }}</p>

                        <!-- Pips de división en escalera -->
                        <div class="rung-pips" aria-hidden="true">
                          @for (d of divisions; track d; let di = $index) {
                            <div
                              class="rung-pip"
                              [class.filled]="r.level < fr.rank.level || (r.level === fr.rank.level && di <= fr.division)"
                            ></div>
                          }
                        </div>
                      </div>

                      @if (r.level < fr.rank.level) {
                        <span class="status-pill done">Completado</span>
                      } @else if (r.level === fr.rank.level) {
                        <span class="status-pill current">Div. {{ fr.divLabel }}</span>
                      } @else {
                        @if (auth.isCoach()) {
                          <span class="status-pill preview">Vista previa</span>
                        } @else {
                          <span class="status-pill locked">Bloqueado</span>
                        }
                      }
                    </div>
                  }
                </div>
              </section>

              <!-- Guide Section -->
              <section class="guide-section" aria-labelledby="guide-heading">
                <h2 id="guide-heading" class="section-heading">Cómo Ganar XP</h2>
                <div class="guide-grid">
                  <div class="guide-item">
                    <span class="guide-icon" aria-hidden="true">
                      <fc-icon name="calendar" [size]="20"></fc-icon>
                    </span>
                    <div class="guide-text">
                      <p class="tabular-nums">+10 XP por día</p>
                      <span>Por cada entrenamiento finalizado</span>
                    </div>
                  </div>
                  <div class="guide-item">
                    <span class="guide-icon" aria-hidden="true">
                      <fc-icon name="dumbbell" [size]="20"></fc-icon>
                    </span>
                    <div class="guide-text">
                      <p class="tabular-nums">+1 XP por serie</p>
                      <span>Por cada set registrado con éxito</span>
                    </div>
                  </div>
                  <div class="guide-item">
                    <span class="guide-icon" aria-hidden="true">
                      <fc-icon name="trending-up" [size]="20"></fc-icon>
                    </span>
                    <div class="guide-text">
                      <p class="tabular-nums">+50 XP por mejora</p>
                      <span>Por cada kg extra sobre tu récord</span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        }
      } @else {
        <div class="scroll-container" aria-busy="true" aria-label="Cargando rango del atleta">
          <div class="rank-skeleton-hero"></div>
          <div class="rank-skeleton-list">
            @for (i of [1, 2, 3]; track i) {
              <div class="rank-skeleton-row"></div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styleUrls: ['./rank-page.component.scss']
})
export class RankPageComponent implements OnInit {
  readonly svc = inject(RankService);
  readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly store = inject(ProgressStore);

  readonly allRanks = RANKS;
  readonly divisions = DIVISIONS;

  safePct(val: number | null | undefined): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.round(Math.min(100, Math.max(0, val))) : 0;
  }

  async ngOnInit() {
    await this.svc.load();
    const myId = this.auth.user()?.id;
    if (myId) {
      await this.store.loadWeightImproved(myId);
    }
  }
}
