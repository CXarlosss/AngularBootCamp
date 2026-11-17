import { Injectable, NgZone, inject, signal, computed } from '@angular/core';
import { HapticService } from './haptic.service';

@Injectable({ providedIn: 'root' })
export class RestTimerService {
  private ngZone = inject(NgZone);
  private haptic = inject(HapticService);

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private endTime: number | null = null;

  remaining = signal(0);
  total     = signal(0);
  isRunning = signal(false);

  progress = computed(() =>
    this.total() > 0
      ? Math.round(((this.total() - this.remaining()) / this.total()) * 100)
      : 0
  );

  start(seconds: number): void {
    this.stop();
    this.total.set(seconds);
    this.remaining.set(seconds);
    this.isRunning.set(true);
    
    // Guardamos el momento exacto en el que debería terminar (sin drift)
    this.endTime = Date.now() + (seconds * 1000);

    // Ejecutar el tick fuera de la zona de Angular
    // Evita 5 ciclos globales de Change Detection por segundo en toda la aplicación
    this.ngZone.runOutsideAngular(() => {
      this.intervalId = setInterval(() => {
        this.updateTimer();
      }, 200);
    });
  }

  private updateTimer(): void {
    if (!this.endTime) return;

    const now = Date.now();
    const diff = Math.max(0, Math.ceil((this.endTime - now) / 1000));

    // Solo actualizar el Signal si el segundo cambió para minimizar repintados
    if (this.remaining() !== diff) {
      this.remaining.set(diff);
    }

    if (diff <= 0) {
      this.finish();
    }
  }

  skip(): void {
    this.finish();
  }

  adjust(deltaSeconds: number): void {
    if (!this.isRunning() || !this.endTime) return;
    const newRemaining = Math.max(0, this.remaining() + deltaSeconds);
    if (newRemaining <= 0) {
      this.finish();
      return;
    }
    this.remaining.set(newRemaining);
    this.total.update(t => Math.max(newRemaining, t + deltaSeconds));
    this.endTime = Date.now() + (newRemaining * 1000);
    this.haptic.trigger('light');
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.endTime = null;
    this.isRunning.set(false);
  }

  private finish(): void {
    this.stop();
    this.remaining.set(0);

    // Patrón de vibración háptico para finalizar descanso (Largo - corto - largo)
    this.haptic.vibrate([200, 100, 300]);
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
