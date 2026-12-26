import { Component, inject, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { WorkoutStore } from '../../../state/workout.store';
import { AuthService } from '../../../core/auth/auth.service';
import { WorkoutDetailModalComponent } from './workout-detail-modal.component';
import { WorkoutLog } from '../../../core/models/workout-log.model';
import { exerciseGroupingKey } from '../../../core/models/exercise-catalog.model';
import { HistoryEmptyStateComponent } from './history-empty-state.component';
import { Router } from '@angular/router';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-workout-history-page',
  standalone: true,
  imports: [CommonModule, DatePipe, WorkoutDetailModalComponent, HistoryEmptyStateComponent, FcIconComponent],
  template: `
    <div class="history-page ptr-container" 
         [class.pulling]="isPulling" 
         [class.refreshing]="isRefreshing"
         (touchstart)="onTouchStart($event)"
         (touchmove)="onTouchMove($event)"
         (touchend)="onTouchEnd()">
         
      <div class="ptr-indicator" aria-hidden="true">
        <div class="ptr-spinner"></div>
        <span class="ptr-text">Actualizando...</span>
      </div>

      <header class="header">
        <button type="button" class="back-btn" (click)="goBack()" aria-label="Volver">
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </button>
        <div class="header-meta">
          <h1>Historial de Entrenamientos</h1>
          @if (store.history().length > 0) {
            <p class="header-sub tabular-nums">{{ store.history().length }} sesiones registradas</p>
          }
        </div>
      </header>

      @if (store.loading() && store.history().length === 0) {
        <div class="history-skeletons" aria-busy="true" aria-label="Cargando historial">
          @for (i of [1,2,3]; track i) {
            <div class="history-skeleton-card"></div>
          }
        </div>
      } @else if (store.history().length === 0) {
        <fc-history-empty-state (startWorkout)="goStartWorkout()" />
      } @else {
        <div class="history-list" role="list" aria-label="Lista de entrenamientos completados">
          @for (log of store.history(); track log.id) {
            <button type="button" role="listitem" class="hc-card" (click)="openDetail(log)">
              <div class="hc-header">
                <div class="hc-icon-wrap" aria-hidden="true">
                  <fc-icon name="dumbbell" [size]="20" aria-hidden="true"></fc-icon>
                </div>
                <div class="hc-title-group">
                  <h2 class="hc-title">{{ log.loggedDate | date:'fullDate' }}</h2>
                  <span class="hc-subtitle">{{ getSessionLabel(log) }}</span>
                </div>
                <fc-icon name="arrow-right" [size]="18" class="hc-arrow" aria-hidden="true"></fc-icon>
              </div>
              <div class="hc-last-stats tabular-nums">
                <div class="hc-stat">
                  <span class="hc-stat-value">{{ log.sets.length }}</span>
                  <span class="hc-stat-label">Series</span>
                </div>
                <div class="hc-stat">
                  <span class="hc-stat-value">{{ getExerciseCount(log) }}</span>
                  <span class="hc-stat-label">Ejercicios</span>
                </div>
                <div class="hc-stat">
                  <span class="hc-stat-value">{{ getSessionVolume(log) | number:'1.0-0' }} kg</span>
                  <span class="hc-stat-label">Volumen</span>
                </div>
              </div>
            </button>
          }
        </div>
      }
      
      @if (selectedLog) {
        <app-workout-detail-modal 
          [log]="selectedLog" 
          (close)="closeDetail()" 
        />
      }
    </div>
  `,
  styleUrl: './workout-history.page.scss'
})
export class WorkoutHistoryPageComponent implements OnInit {
  store = inject(WorkoutStore);
  private auth = inject(AuthService);
  private router = inject(Router);
  
  selectedLog: WorkoutLog | null = null;

  // PTR state
  isPulling = false;
  isRefreshing = false;
  private touchStartY = 0;

  async ngOnInit() {
    const userId = this.auth.user()?.id;
    if (userId) {
      await this.store.loadHistory(userId);
    }
  }

  getSessionLabel(log: WorkoutLog): string {
    const routine = log.routineNameSnapshot?.trim();
    const day = log.dayLabelSnapshot?.trim();
    const dayPart = day
      ? (log.dayNumberSnapshot ? `Día ${log.dayNumberSnapshot}: ${day}` : day)
      : (log.dayNumberSnapshot ? `Día ${log.dayNumberSnapshot}` : '');

    if (routine && dayPart) return `${routine} · ${dayPart}`;
    if (routine) return routine;
    if (dayPart) return dayPart;
    return 'Entrenamiento · Completado ✓';
  }

  getExerciseCount(log: WorkoutLog): number {
    return new Set(
      log.sets.map(s => exerciseGroupingKey(s.catalogExerciseId, s.exerciseName, s.exerciseId))
    ).size;
  }

  getSessionVolume(log: WorkoutLog): number {
    return log.sets.reduce((sum, s) => sum + (s.weightKg * s.repsDone), 0);
  }

  goBack() {
    window.history.back();
  }

  goStartWorkout() {
    this.router.navigate(['/client/dashboard']);
  }

  openDetail(log: WorkoutLog) {
    this.selectedLog = log;
  }

  closeDetail() {
    this.selectedLog = null;
  }

  // Pull to refresh logic
  onTouchStart(e: TouchEvent) {
    if (window.scrollY === 0) {
      this.touchStartY = e.touches[0].clientY;
    }
  }

  onTouchMove(e: TouchEvent) {
    if (this.touchStartY > 0 && !this.isRefreshing) {
      const diff = e.touches[0].clientY - this.touchStartY;
      if (diff > 30) {
        this.isPulling = true;
      }
    }
  }

  async onTouchEnd() {
    if (this.isPulling && !this.isRefreshing) {
      this.isPulling = false;
      this.isRefreshing = true;
      const userId = this.auth.user()?.id;
      if (userId) {
        await this.store.loadHistory(userId);
      }
      this.isRefreshing = false;
    }
    this.touchStartY = 0;
  }
}
