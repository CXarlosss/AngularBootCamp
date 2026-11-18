import { Injectable, inject, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs/operators';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

@Injectable({ providedIn: 'root' })
export class PwaService {
  private swUpdate = inject(SwUpdate, { optional: true });

  // Señales reactivas
  readonly updateAvailable = signal<boolean>(false);
  readonly canInstall = signal<boolean>(false);
  readonly isInstalled = signal<boolean>(false);
  readonly isIos = signal<boolean>(false);
  readonly showIosInstructions = signal<boolean>(false);

  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  constructor() {
    this.checkStandalone();
    this.checkIos();
    this.initSwUpdate();
    this.initInstallPrompt();
  }

  private checkStandalone(): void {
    if (typeof window === 'undefined') return;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
    this.isInstalled.set(isStandalone);
  }

  private checkIos(): void {
    if (typeof window === 'undefined') return;
    const ua = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(ua);
    this.isIos.set(isIosDevice);
  }

  private initSwUpdate(): void {
    if (!this.swUpdate || !this.swUpdate.isEnabled) return;

    this.swUpdate.versionUpdates
      .pipe(filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'))
      .subscribe(() => {
        // Detectar si hay un entreno activo guardado en localStorage
        const hasActiveWorkout = !!localStorage.getItem('active_workout');
        if (hasActiveWorkout) {
          console.log('[PWA] Actualización lista, pero hay un entreno activo. Esperando finalización.');
        }
        this.updateAvailable.set(true);
      });
  }

  private initInstallPrompt(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.canInstall.set(true);
    });

    window.addEventListener('appinstalled', () => {
      this.canInstall.set(false);
      this.isInstalled.set(true);
      this.deferredPrompt = null;
    });
  }

  async promptInstall(): Promise<boolean> {
    if (this.isIos()) {
      this.showIosInstructions.set(true);
      return false;
    }

    if (!this.deferredPrompt) return false;

    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    this.deferredPrompt = null;
    this.canInstall.set(false);
    return outcome === 'accepted';
  }

  closeIosInstructions(): void {
    this.showIosInstructions.set(false);
  }

  applyUpdate(): void {
    const hasActiveWorkout = !!localStorage.getItem('active_workout');
    if (hasActiveWorkout) {
      const confirmReload = confirm('Tienes un entrenamiento en curso. ¿Deseas recargar ahora para actualizar la aplicación?');
      if (!confirmReload) return;
    }

    if (this.swUpdate) {
      this.swUpdate.activateUpdate().then(() => document.location.reload());
    } else {
      document.location.reload();
    }
  }

  dismissUpdate(): void {
    this.updateAvailable.set(false);
  }
}
