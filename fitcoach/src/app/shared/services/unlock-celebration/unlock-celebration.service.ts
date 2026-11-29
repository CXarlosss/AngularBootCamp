// src/app/shared/services/unlock-celebration/unlock-celebration.service.ts

import { Injectable, signal } from '@angular/core';

export type UnlockType = 'color' | 'pattern' | 'frame' | 'rank' | 'badge';

export interface UnlockItem {
  id: string;
  type: UnlockType;
  name: string;
  emoji: string;
  description?: string;
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
}

@Injectable({ providedIn: 'root' })
export class UnlockCelebrationService {
  activeUnlock = signal<UnlockItem | null>(null);
  private lastTriggerEl: HTMLElement | null = null;

  /**
   * Dispara la celebración épica y guarda el disparador enfocado antes de aplicar [inert]
   */
  celebrate(item: UnlockItem, trigger?: HTMLElement | null) {
    if (trigger !== undefined) {
      this.lastTriggerEl = trigger;
    } else if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      this.lastTriggerEl = document.activeElement;
    } else {
      this.lastTriggerEl = null;
    }
    this.activeUnlock.set(item);
  }

  /**
   * Devuelve y limpia el elemento disparador para restaurar foco al cerrar
   */
  consumeTrigger(): HTMLElement | null {
    const el = this.lastTriggerEl;
    this.lastTriggerEl = null;
    return el;
  }

  /**
   * Cierra el overlay
   */
  dismiss() {
    this.activeUnlock.set(null);
  }
}
