// src/app/shared/services/unlock-celebration/unlock-celebration.service.ts

import { Injectable, signal } from '@angular/core';
import {
  CosmeticRarity,
  RankId,
  UnseenCosmeticSummary,
} from '../../../core/progression/progression.models';

export type UnlockType = 'color' | 'pattern' | 'frame' | 'rank' | 'badge' | 'migration';
export type CelebrationKind = 'promotion' | 'migration_summary';

export interface UnlockItem {
  id: string;
  kind?: CelebrationKind;
  type: UnlockType;
  name: string;
  emoji: string;
  description?: string;
  rarity?: CosmeticRarity;
  rankId?: RankId;
  rankLabel?: string;
  divLabel?: string | null;
  xpTotal?: number;
  primaryReward?: UnseenCosmeticSummary | null;
  extraRewards?: UnseenCosmeticSummary[];
  migrationRewards?: UnseenCosmeticSummary[];
  unseenIds?: string[];
}

@Injectable({ providedIn: 'root' })
export class UnlockCelebrationService {
  private readonly PENDING_STORAGE_KEY = 'fc_pending_unlock_celebration';
  private readonly RAYS_PREF_KEY = 'fc_ascenso_rays_enabled';

  readonly activeUnlock = signal<UnlockItem | null>(null);
  readonly raysEnabled = signal<boolean>(this.readRaysPreference());

  private lastTriggerEl: HTMLElement | null = null;
  private readonly shownSessionKeys = new Set<string>();

  /**
   * Dispara el modal de Ascenso o el modal resumen único de migración.
   * Deduplica por `id` en la sesión para impedir cascadas.
   */
  celebrate(item: UnlockItem, trigger?: HTMLElement | null): boolean {
    if (this.shownSessionKeys.has(item.id) && this.activeUnlock()?.id !== item.id) {
      return false;
    }

    // Si ya hay un modal resumen de migración activo, nunca apilar otro encima en cascada
    if (
      this.activeUnlock()?.kind === 'migration_summary' &&
      item.kind !== 'migration_summary'
    ) {
      return false;
    }

    if (trigger !== undefined) {
      this.lastTriggerEl = trigger;
    } else if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
    ) {
      this.lastTriggerEl = document.activeElement;
    } else {
      this.lastTriggerEl = null;
    }

    this.shownSessionKeys.add(item.id);
    this.persistPending(item);
    this.activeUnlock.set(item);
    return true;
  }

  toggleRays(): void {
    const next = !this.raysEnabled();
    this.raysEnabled.set(next);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.RAYS_PREF_KEY, next ? '1' : '0');
      }
    } catch {
      // Ignorar si almacenamiento no está disponible
    }
  }

  setRaysEnabled(enabled: boolean): void {
    this.raysEnabled.set(enabled);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.RAYS_PREF_KEY, enabled ? '1' : '0');
      }
    } catch {
      // Ignorar
    }
  }

  /**
   * Restaura una celebración no confirmada (ej. diferida por botón atrás en visita previa)
   */
  restorePending(): void {
    if (this.activeUnlock()) return;
    try {
      const raw =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem(this.PENDING_STORAGE_KEY)
          : null;
      if (!raw) return;
      const item = JSON.parse(raw) as UnlockItem;
      if (item && item.id && item.name) {
        this.shownSessionKeys.add(item.id);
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
   */
  deferUntilNextVisit(): void {
    this.activeUnlock.set(null);
  }

  /**
   * Cierra el overlay tras confirmación explícita del usuario y borra el pendiente
   */
  dismiss(): void {
    this.clearPending();
    this.activeUnlock.set(null);
  }

  resetSessionGuards(): void {
    this.shownSessionKeys.clear();
  }

  private readRaysPreference(): boolean {
    try {
      if (typeof localStorage === 'undefined') return true;
      const stored = localStorage.getItem(this.RAYS_PREF_KEY);
      if (stored === '0') return false;
      if (stored === '1') return true;
    } catch {
      // Ignorar
    }
    return true;
  }

  private persistPending(item: UnlockItem): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.PENDING_STORAGE_KEY, JSON.stringify(item));
      }
    } catch {
      // Ignorar
    }
  }

  private clearPending(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(this.PENDING_STORAGE_KEY);
      }
    } catch {
      // Ignorar
    }
  }
}
