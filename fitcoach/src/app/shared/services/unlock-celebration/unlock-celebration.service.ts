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
  private readonly PENDING_STORAGE_KEY = 'fc_pending_unlock_celebration';
  activeUnlock = signal<UnlockItem | null>(null);
  private lastTriggerEl: HTMLElement | null = null;

  /**
   * Dispara la celebración épica, persiste como pendiente hasta confirmación explícita
   * y guarda el disparador enfocado antes de aplicar [inert]
   */
  celebrate(item: UnlockItem, trigger?: HTMLElement | null) {
    if (trigger !== undefined) {
      this.lastTriggerEl = trigger;
    } else if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      this.lastTriggerEl = document.activeElement;
    } else {
      this.lastTriggerEl = null;
    }
    this.persistPending(item);
    this.activeUnlock.set(item);
  }

  /**
   * Restaura una celebración no confirmada (ej. diferida por botón atrás en visita previa)
   */
  restorePending(): void {
    if (this.activeUnlock()) return;
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(this.PENDING_STORAGE_KEY) : null;
      if (!raw) return;
      const item = JSON.parse(raw) as UnlockItem;
      if (item && item.id && item.name) {
        this.lastTriggerEl = null;
        this.activeUnlock.set(item);
      }
    } catch {
      this.clearPending();
    }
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
   * Cierra el overlay sin marcarlo como visto (ej. navegación popstate o transición de ruta)
   * para que reaparezca en la siguiente visita o al terminar la navegación imperativa
   */
  deferUntilNextVisit() {
    this.activeUnlock.set(null);
  }

  /**
   * Cierra el overlay tras confirmación explícita del usuario y borra el pendiente
   */
  dismiss() {
    this.clearPending();
    this.activeUnlock.set(null);
  }

  private persistPending(item: UnlockItem): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.PENDING_STORAGE_KEY, JSON.stringify(item));
      }
    } catch {
      // Ignorar si almacenamiento no está disponible
    }
  }

  private clearPending(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(this.PENDING_STORAGE_KEY);
      }
    } catch {
      // Ignorar si almacenamiento no está disponible
    }
  }
}
