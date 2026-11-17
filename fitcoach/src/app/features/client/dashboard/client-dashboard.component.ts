import {
  Component, inject, signal,
  ChangeDetectionStrategy, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { AuthService }         from '../../../core/auth/auth.service';
import { ClientRoutineService } from '../../../core/services/client-routine.service';
import { AssignedRoutine }      from '../../../core/models/routine.model';
import { WorkoutStore }         from '../../../state/workout.store';
import { ProfileService }       from '../profile/profile.service';
import { computed }             from '@angular/core';
import { RankCardComponent }    from '../../../shared/components/rank-card/rank-card.component';
import { AvatarFrameComponent } from '../../../shared/components/avatar-frame/avatar-frame.component';
import { InitialsPipe }         from '../../../shared/pipes/initials.pipe';
import { RankService }          from '../../../core/services/rank.service';
import { RouterModule }         from '@angular/router';
import { BANNER_COLORS, BANNER_PATTERNS } from '../profile/profile-banner/banner.types';
import { ProfileBannerComponent } from '../profile/profile-banner/profile-banner.component';
import { FcIconComponent }      from '../../../shared/components/icon/fc-icon.component';

import { FcmService } from '../../../core/services/fcm.service';

@Component({
  selector: 'fc-client-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RankCardComponent, RouterModule, ProfileBannerComponent, FcIconComponent],
  template: `
    <div class="client-dash">

      <header class="client-header">
        <div class="header-logo">Fit<span>Coach</span></div>
      </header>

      @if (isLoading()) {
        <!-- SKELETONS -->
        <div class="dashboard-banner-wrapper">
          <div class="skeleton-box" style="height: 120px; width: 100%; border-radius: 12px; margin-bottom: 20px;"></div>
        </div>

        <div class="dash-rank-section" style="margin: 0 16px 20px;">
          <div class="skeleton-box" style="height: 80px; width: 100%; border-radius: 12px;"></div>
        </div>

        <div style="margin: 0 16px 20px;">
          <div class="skeleton-box" style="height: 60px; width: 100%; border-radius: 12px;"></div>
        </div>

        <div style="margin: 0 16px 20px;">
          <div class="skeleton-box" style="height: 200px; width: 100%; border-radius: 16px;"></div>
        </div>
      } @else {
        <!-- CONTENIDO REAL -->
        <div class="dashboard-banner-wrapper">
          <app-profile-banner [useCurrentUser]="true" size="lg" />
          <a class="cd-edit-btn banner-edit-btn" routerLink="/client/profile/banner" aria-label="Personalizar banner">
            <fc-icon name="palette" [size]="16" aria-hidden="true"></fc-icon>
            <span>Personalizar</span>
          </a>
        </div>

        <!-- SISTEMA DE RANGOS -->
        <div class="dash-rank-section" style="margin: 0 16px 20px;">
          <app-rank-card />
        </div>

        <!-- HISTORIAL CARD -->
        <div style="margin: 0 16px 20px;">
          <a class="hc-card" routerLink="/client/history" style="padding: 16px; margin-bottom: 0; display: block; text-decoration: none;">
            <div class="hc-header" style="margin-bottom: 0;">
              <div class="hc-icon-wrap" style="width: 36px; height: 36px;">
                <fc-icon name="clipboard-list" [size]="18" aria-hidden="true"></fc-icon>
              </div>
              <div class="hc-title-group">
                <h3 class="hc-title">Historial de Entrenamientos</h3>
                <span class="hc-subtitle">{{ workoutStore.history().length }} entrenamientos completados</span>
              </div>
              <fc-icon name="arrow-right" [size]="16" class="hc-arrow" aria-hidden="true"></fc-icon>
            </div>
          </a>
        </div>

        @if (routine(); as r) {
          <div class="routine-card">
            <div class="rc-header">
              <div class="rc-badge">Rutina activa</div>

              <div class="rc-progress" [style.--pct]="progressPercent()">
                <svg viewBox="0 0 40 40" class="rc-progress-ring" aria-hidden="true">
                  <circle class="ring-track" cx="20" cy="20" r="16" />
                  <circle class="ring-fill" cx="20" cy="20" r="16" />
                </svg>
                <span class="rc-progress-label">
                  @if (pendingDaysCount() === 0) {
                    <fc-icon name="check" [size]="16" aria-label="Completada"></fc-icon>
                  } @else {
                    {{ (r.routine?.days?.length ?? 0) - pendingDaysCount() + '/' + r.routine?.days?.length }}
                  }
                </span>
              </div>
            </div>

            <h2 class="rc-name">{{ r.routine?.name }}</h2>
            <p class="rc-meta">
              {{ r.routine?.goal ? goalLabel(r.routine!.goal!) : '' }}
            </p>

            <div class="rc-days">
              @for (day of routineDaysStatus(); track day.id; let isFirst = $first) {
                <button
                  type="button"
                  class="day-chip interactive"
                  [class.done]="day.isCompleted"
                  [class.next]="!day.isCompleted && isNextPending(day)"
                  (click)="startWorkout(day.id)"
                  [attr.aria-label]="day.label + (day.isCompleted ? ': completado' : ': ' + day.exercises.length + ' ejercicios')"
                >
                  <div class="day-chip-left">
                    @if (day.isCompleted) {
                      <span class="day-check">
                        <fc-icon name="check" [size]="12" aria-hidden="true"></fc-icon>
                      </span>
                    }
                    <span class="day-label">{{ day.label }}</span>
                  </div>

                  @if (day.isCompleted) {
                    <span class="day-count">Completado</span>
                  } @else {
                    <span class="day-count">{{ day.exercises.length }} ejercicios</span>
                  }
                </button>
              }
            </div>

            @if (pendingDaysCount() === 0) {
              <div class="all-done-msg">
                ¡Semana completada! Tu coach te asignará una nueva rutina pronto.
              </div>
              <button class="btn-start btn-done" disabled>
                <span>Semana completada</span>
                <fc-icon name="award" [size]="18" aria-hidden="true"></fc-icon>
              </button>
            } @else {
              <button class="btn-start" (click)="startFirstPendingWorkout()">
                Continuar entrenamiento
              </button>
            }
          </div>
        } @else {
          <div class="empty-card">
            <div class="empty-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
                stroke="var(--accent, #0F6E56)" stroke-width="1.5" stroke-linecap="round">
                <path d="M18 20V10M12 20V4M6 20v-6"/>
              </svg>
            </div>
            <p class="empty-title">Sin rutina asignada</p>
            <p class="empty-sub">Tu entrenador te enviará una rutina pronto</p>
          </div>
        }
      }
      
    </div>
  `,
  styleUrl: './client-dashboard.component.css',
})
export class ClientDashboardComponent implements OnInit {
  auth    = inject(AuthService);
  router  = inject(Router);
  workoutStore = inject(WorkoutStore);
  profileSvc = inject(ProfileService);
  rankSvc = inject(RankService);
  private clientRoutineSvc = inject(ClientRoutineService);
  private fcm = inject(FcmService);

  profile = computed(() => this.profileSvc.profile());
  userName = computed(() => this.profile()?.full_name || 'Atleta');
  bannerColor = computed(() => this.profile()?.banner_color || 'c0');
  bannerPattern = computed(() => this.profile()?.banner_pattern || 'p0');
  specialFrame = computed(() => this.profile()?.equipped_frame || null);
  totalXp = computed(() => this.rankSvc.athleteRank()?.xpTotal ?? 0);
  currentRank = computed(() => this.rankSvc.fullRank()?.rank ?? null);
  currentDivision = computed(() => this.rankSvc.fullRank()?.divLabel ?? 'IV');

  bannerGradient = computed(() => {
    const color = BANNER_COLORS.find(c => c.id === this.bannerColor()) || BANNER_COLORS[0];
    return color.gradient;
  });

  patternClass = computed(() => {
    const pattern = BANNER_PATTERNS.find(p => p.id === this.bannerPattern()) || BANNER_PATTERNS[0];
    return `cd-banner-pattern ${pattern.cssClass}`;
  });

  rankFrameColor = computed(() => this.rankSvc.fullRank()?.rank?.color ?? 'transparent');
  rankBadgeBg = computed(() => this.rankSvc.fullRank() ? `${this.rankSvc.fullRank()!.rank.color}33` : 'rgba(255,255,255,0.1)');

  routine = signal<AssignedRoutine | null>(null);
  completedDaysList = signal<string[]>([]);

  routineDaysStatus = computed(() => {
    const r = this.routine();
    const history = this.workoutStore.history();
    const dbCompleted = this.completedDaysList();
    if (!r || !r.routine?.days) return [];

    return r.routine.days.map(day => {
      const isCompletedInHistory = history.some(log => 
        log.assignedRoutineId === r.id && 
        log.dayId === day.id &&
        log.completed
      );
      const isCompletedInDB = dbCompleted.includes(day.id);
      
      return {
        ...day,
        isCompleted: isCompletedInHistory || isCompletedInDB
      };
    });
  });

  pendingDaysCount = computed(() => {
    return this.routineDaysStatus().filter(d => !d.isCompleted).length;
  });

  progressPercent = computed(() => {
    const total = this.routine()?.routine?.days?.length ?? 0;
    if (total === 0) return 0;
    const done = total - this.pendingDaysCount();
    return Math.round((done / total) * 100);
  });

  isNextPending(day: { id: string; isCompleted: boolean }): boolean {
    const firstPending = this.routineDaysStatus().find(d => !d.isCompleted);
    return firstPending?.id === day.id;
  }

  greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 20) return 'Buenas tardes';
    return 'Buenas noches';
  };

  firstName = () =>
    (this.auth.profile()?.fullName ?? 'atleta').split(' ')[0];

  initials = (name: string) =>
    name.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();

  goalLabel = (goal?: string) => ({
    hypertrophy:  'Hipertrofia',
    strength:     'Fuerza',
    weight_loss:  'Pérdida de peso',
    mobility:     'Movilidad',
  }[goal ?? ''] ?? goal ?? '');

  async ngOnInit(): Promise<void> {
    this.fcm.initialize();
    
    const profile = this.auth.profile();
    if (profile?.id) {
      this.loadData(profile.id);
    } else {
      const sub = toObservable(this.auth.profile).subscribe(p => {
        if (p?.id) {
          this.loadData(p.id);
          sub.unsubscribe();
        }
      });
    }
  }

  isLoading = signal(true);

  private async loadData(clientId: string) {
    console.log('[Dashboard] Cargando datos para:', clientId);
    this.isLoading.set(true);
    try {
      const [assigned] = await Promise.all([
        this.clientRoutineSvc.getActiveRoutine(clientId),
        this.workoutStore.loadHistory(clientId),
        this.profileSvc.load()
      ]);
      
      this.routine.set(assigned);

      if (assigned) {
        const completedDays = await this.clientRoutineSvc.getCompletedDays(clientId, assigned.routineId, assigned.startDate);
        this.completedDaysList.set(completedDays);
        console.log('[Dashboard] Días completados cargados:', completedDays);
      }
    } catch (err) {
      console.error('[Dashboard] Error cargando datos:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  startWorkout(dayId: string): void {
    console.log('[Dashboard] startWorkout click con dayId:', dayId);
    
    // Ahora permitimos navegar aunque esté completado, para que el atleta vea la 
    // pantalla de 'Entrenamiento completado' en lugar de que el botón no haga nada.

    this.router.navigate(['/client/workout'], { 
      queryParams: { dayId } 
    }).then(nav => {
      console.log('[Dashboard] Navegación a workout exitosa:', nav);
    });
  }

  startFirstPendingWorkout(): void {
    const next = this.routineDaysStatus().find(d => !d.isCompleted);
    if (next) {
      this.startWorkout(next.id);
    }
  }
}
