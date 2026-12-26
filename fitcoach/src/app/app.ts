import { Component, inject, OnInit, OnDestroy, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { ChatStore } from './state/chat.store';
import { WorkoutEventsService } from './core/services/workout-events.service';
import { ChatService } from './core/services/chat.service';
import { TelemetryService } from './core/services/telemetry.service';
import { SyncQueueService } from './core/services/sync-queue.service';
import { ThemeService } from './core/services/theme.service';

import { PwaPromptComponent } from './shared/components/pwa-prompt/pwa-prompt.component';
import { OfflineIndicatorComponent } from './shared/components/offline-indicator/offline-indicator.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, PwaPromptComponent, OfflineIndicatorComponent],
  template: `
    <app-offline-indicator />
    <router-outlet />
    <app-pwa-prompt />
  `,
})
export class App implements OnInit, OnDestroy {
  private destroyRef   = inject(DestroyRef);
  private chatStore    = inject(ChatStore);
  private events       = inject(WorkoutEventsService);
  private chatService  = inject(ChatService);
  private telemetry    = inject(TelemetryService);
  private syncQueue    = inject(SyncQueueService);
  private themeService = inject(ThemeService);

  private sessionId = crypto.randomUUID();
  private sessionStartTime = Date.now();
  private visibilityHandler = () => this.handleVisibilityChange();

  async ngOnInit() {
    this.themeService.loadPreference();

    // 1. RECUPERACIÓN DE SESIÓN ANTERIOR (siempre rescatar dead-letter aunque arranque sin red)
    await this.syncQueue.recoverDeadLetterWorkouts();
    if (navigator.onLine) {
      await this.syncQueue.flushPending();
    }
    
    // 2. TELEMETRY: app_opened
    this.telemetry.track('app_opened', {
      session_id: this.sessionId,
      timestamp: this.sessionStartTime,
      device_type: this.detectDeviceType(),
      referrer: document.referrer || 'direct'
    });
    
    // 3. REGISTRAR VISIBILITY CHANGE
    document.addEventListener('visibilitychange', this.visibilityHandler);

    // Suscribir el chat a los eventos de workout completado (protegido contra fugas)
    this.events.workoutCompleted$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(async (event) => {
        const volume = Math.round(event.totalVolume).toLocaleString('es-ES');
        await this.chatService.sendMessage(
          event.clientId,
          event.coachId,
          `${event.clientName} completó un entrenamiento — ${event.totalSets} series · ${volume} kg de volumen`,
          'system'
        );
      });
  }

  ngOnDestroy() {
    document.removeEventListener('visibilitychange', this.visibilityHandler);
  }

  private handleVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      this.telemetry.track('app_closed', {
        session_id: this.sessionId,
        session_duration_ms: Date.now() - this.sessionStartTime,
        timestamp: Date.now()
      });
      
      if (navigator.onLine) {
        this.syncQueue.attemptUrgentFlush().catch(() => {
          // Fallback a IndexedDB
        });
      }
    } else if (document.visibilityState === 'visible' && navigator.onLine) {
      // Al volver a primer plano (especialmente iOS Safari sin Background Sync), reintentar cola pendiente
      this.syncQueue.flushPending().catch(() => {
        // Fallback a IndexedDB
      });
    }
  }

  private detectDeviceType(): string {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return 'android';
    if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
    return 'desktop';
  }
}
