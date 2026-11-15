import { Injectable, OnDestroy } from '@angular/core';

interface WakeLockSentinelLike extends EventTarget {
  readonly released: boolean;
  readonly type: 'screen';
  release(): Promise<void>;
  onrelease: ((this: WakeLockSentinelLike, ev: Event) => void) | null;
}

@Injectable({ providedIn: 'root' })
export class WakeLockService implements OnDestroy {
  private wakeLock: WakeLockSentinelLike | null = null;

  private visibilityHandler = () => {
    // Si la app vuelve a primer plano y perdimos el lock, lo reclamamos
    if (typeof document !== 'undefined' && document.visibilityState === 'visible' && this.wakeLock === null) {
      this.request();
    }
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  async request(): Promise<void> {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      try {
        const lock = await (navigator as any).wakeLock.request('screen');
        if (lock) {
          this.wakeLock = lock;
          lock.addEventListener('release', () => {
            this.wakeLock = null;
          });
        }
      } catch (err) {
        console.warn('WakeLock bloqueado o no soportado por el navegador/OS:', err);
      }
    }
  }

  release(): void {
    if (this.wakeLock !== null) {
      try {
        this.wakeLock.release();
      } catch {
        // Ignorar fallos si ya estaba liberado
      }
      this.wakeLock = null;
    }
  }

  ngOnDestroy(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
    this.release();
  }
}
