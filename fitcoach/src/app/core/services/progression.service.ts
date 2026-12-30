import { Injectable, inject, signal, computed } from '@angular/core';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';
import { RankService } from './rank.service';
import { OfflineStorageService } from './offline-storage.service';
import { SyncQueueService } from './sync-queue.service';
import { COSMETIC_CATALOG } from '../progression/progression.catalog';
import { formatLegacyCosmeticName, getLegacyCosmeticMeta } from '../progression/cosmetic-visuals';
import {
  CollectionId,
  CosmeticRarity,
  EquippedCosmetics,
  ProgressionSnapshot,
  UnseenCosmeticSummary,
  UserCosmeticUnlock,
  WorkoutXpAwardResult,
} from '../progression/progression.models';

export type EditorTab = 'color' | 'texture' | 'frame' | 'banner';

export interface RewardProgress {
  current: number;
  target: number;
  pct: number;
  label: string;
}

export interface RewardCatalogEntry {
  id: string;
  slot: EditorTab | 'title';
  name: string;
  rarity: CosmeticRarity;
  sourceType: 'rank' | 'milestone' | 'collection' | 'legacy';
  collectionId: CollectionId | null;
  unlocked: boolean;
  equipped: boolean;
  isLegacy: boolean;
  requirementLabel: string;
  progress: RewardProgress | null;
}

export interface EquipCosmeticsResult {
  equipped: EquippedCosmetics;
  queuedOffline: boolean;
}

export interface EquipCosmeticsOptions {
  /** Si es true (p. ej. botón «Equipar ahora» del modal Ascenso), exige confirmación real del servidor */
  requireServerConfirmation?: boolean;
}

const MISSING_SPRINT17A_EQUIP_MSG =
  'No se pudo guardar porque la actualización del servidor (sprint17a) aún no está aplicada. Tus cosméticos actuales siguen intactos.';

const SERVER_CONFIRM_OFFLINE_MSG =
  'Sin conexión: conéctate para confirmar el equipamiento en el servidor.';

export interface EditorCosmeticItem {
  id: string;
  slot: EditorTab;
  name: string;
  rarity: CosmeticRarity;
  unlocked: boolean;
  isLegacy: boolean;
  isClearOption?: boolean;
  collectionId: CollectionId | null;
  requirementLabel: string;
}

const DEFAULT_EQUIPPED: EquippedCosmetics = {
  color: 'color_gris_acero',
  texture: null,
  frame: 'none',
  banner: null,
  title: null,
  legacyColor: null,
  legacyPattern: null,
};

@Injectable({ providedIn: 'root' })
export class ProgressionService {
  private readonly sb = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);
  private readonly rankSvc = inject(RankService);
  private readonly offlineStorage = inject(OfflineStorageService);
  private readonly syncQueue = inject(SyncQueueService);

  readonly equipped = signal<EquippedCosmetics>({ ...DEFAULT_EQUIPPED });
  readonly unlocks = signal<UserCosmeticUnlock[]>([]);
  readonly unseenUnlocks = signal<UnseenCosmeticSummary[]>([]);
  readonly migrationSummaryPending = signal<boolean>(false);
  readonly migrationUnlocks = signal<UnseenCosmeticSummary[]>([]);
  readonly isCoach = signal<boolean>(false);
  readonly loading = signal<boolean>(false);
  readonly isOfflineSnapshot = signal<boolean>(false);
  readonly usingLegacyFallback = signal<boolean>(false);

  readonly unlockedIdSet = computed<Set<string>>(() => {
    const set = new Set<string>(['color_gris_acero', 'none']);
    for (const u of this.unlocks()) {
      set.add(u.cosmeticId);
    }
    return set;
  });

  isUnlocked(id: string | null | undefined): boolean {
    if (!id || id === 'none' || id === 'color_gris_acero') return true;
    if (this.isCoach()) return true;
    return this.unlockedIdSet().has(id);
  }

  getItemsForTab(tab: EditorTab): EditorCosmeticItem[] {
    const items: EditorCosmeticItem[] = [];

    // Opción explícita para limpiar slots opcionales
    if (tab === 'texture') {
      items.push({
        id: 'none',
        slot: 'texture',
        name: 'Sin textura',
        rarity: 'common',
        unlocked: true,
        isLegacy: false,
        isClearOption: true,
        collectionId: null,
        requirementLabel: 'Disponible siempre',
      });
    } else if (tab === 'frame') {
      items.push({
        id: 'none',
        slot: 'frame',
        name: 'Sin marco',
        rarity: 'common',
        unlocked: true,
        isLegacy: false,
        isClearOption: true,
        collectionId: null,
        requirementLabel: 'Disponible siempre',
      });
    } else if (tab === 'banner') {
      items.push({
        id: 'none',
        slot: 'banner',
        name: 'Color + Textura',
        rarity: 'common',
        unlocked: true,
        isLegacy: false,
        isClearOption: true,
        collectionId: null,
        requirementLabel: 'Usa tu combinación personalizada',
      });
    }

    // 1. Catálogo oficial (ID y nombre únicos)
    const catalogIds = new Set<string>();
    for (const entry of COSMETIC_CATALOG) {
      catalogIds.add(entry.id);
      if (entry.slot !== tab) continue;
      items.push({
        id: entry.id,
        slot: tab,
        name: entry.name,
        rarity: entry.rarity,
        unlocked: this.isUnlocked(entry.id),
        isLegacy: false,
        collectionId: entry.collectionId,
        requirementLabel: entry.requirementLabel,
      });
    }

    // 2. Ítems antiguos poseídos por el atleta marcados como «Legado»
    const seenLegacy = new Set<string>();
    for (const u of this.unlocks()) {
      if (catalogIds.has(u.cosmeticId) || seenLegacy.has(u.cosmeticId)) continue;
      if (u.cosmeticId === 'none' || u.cosmeticId === 'p0') continue;

      const meta = getLegacyCosmeticMeta(u.cosmeticId);
      const inferredSlot: EditorTab =
        meta?.editorSlot ?? (u.slot === 'legacy_frame' || u.slot === 'frame' ? 'frame' : 'color');

      if (inferredSlot !== tab) continue;
      seenLegacy.add(u.cosmeticId);

      items.push({
        id: u.cosmeticId,
        slot: tab,
        name: formatLegacyCosmeticName(u.cosmeticId, tab),
        rarity: 'common',
        unlocked: true,
        isLegacy: true,
        collectionId: null,
        requirementLabel: 'Desbloqueado previamente (Legado)',
      });
    }

    return items;
  }

  /**
   * Lista completa de recompensas para /client/rewards.
   * Sin sprint17a (usingLegacyFallback), NUNCA inventa desbloqueos ni barras de progreso.
   */
  getAllRewards(): RewardCatalogEntry[] {
    const eq = this.equipped();
    const isLegacyFallback = this.usingLegacyFallback();
    const rank = this.rankSvc.athleteRank();
    const entries: RewardCatalogEntry[] = [];
    const catalogIds = new Set<string>();

    const isEquippedId = (id: string, slot: EditorTab | 'title'): boolean => {
      switch (slot) {
        case 'color':
          return eq.color === id && !eq.banner;
        case 'texture':
          return eq.texture === id && !eq.banner;
        case 'frame':
          return eq.frame === id;
        case 'banner':
          return eq.banner === id;
        case 'title':
          return eq.title === id;
      }
    };

    const computeRealProgress = (
      item: (typeof COSMETIC_CATALOG)[number],
      unlocked: boolean
    ): RewardProgress | null => {
      if (unlocked || isLegacyFallback || !rank) return null;

      if (item.sourceType === 'rank' && item.requiredXp !== null && item.requiredXp > 0) {
        const current = Math.min(rank.xpTotal, item.requiredXp);
        const pct = Math.min(100, Math.max(0, Math.round((current / item.requiredXp) * 100)));
        return {
          current,
          target: item.requiredXp,
          pct,
          label: `${current.toLocaleString('es-ES')} / ${item.requiredXp.toLocaleString('es-ES')} XP`,
        };
      }

      if (item.sourceType === 'milestone' && item.milestoneThreshold && item.milestoneThreshold > 0) {
        if (item.milestoneMetric === 'days_xp') {
          const targetSessions = Math.round(item.milestoneThreshold / 10);
          const currentSessions = Math.min(Math.floor(rank.daysXp / 10), targetSessions);
          const pct = Math.min(100, Math.max(0, Math.round((currentSessions / targetSessions) * 100)));
          return {
            current: currentSessions,
            target: targetSessions,
            pct,
            label: `${currentSessions} / ${targetSessions} sesiones`,
          };
        }
        if (item.milestoneMetric === 'sets_xp') {
          const currentSets = Math.min(rank.setsXp, item.milestoneThreshold);
          const pct = Math.min(100, Math.max(0, Math.round((currentSets / item.milestoneThreshold) * 100)));
          return {
            current: currentSets,
            target: item.milestoneThreshold,
            pct,
            label: `${currentSets} / ${item.milestoneThreshold} series`,
          };
        }
        // active_weeks (Holograma) no viene en snapshot aún: no inventar progreso
        return null;
      }

      // Colecciones (Fase 5): no inventar progreso
      return null;
    };

    for (const item of COSMETIC_CATALOG) {
      catalogIds.add(item.id);
      const unlocked = this.isUnlocked(item.id);
      entries.push({
        id: item.id,
        slot: item.slot,
        name: item.name,
        rarity: item.rarity,
        sourceType: item.sourceType === 'rank' || item.sourceType === 'milestone' || item.sourceType === 'collection'
          ? item.sourceType
          : 'rank',
        collectionId: item.collectionId,
        unlocked,
        equipped: isEquippedId(item.id, item.slot),
        isLegacy: false,
        requirementLabel: item.requirementLabel,
        progress: computeRealProgress(item, unlocked),
      });
    }

    // Ítems antiguos poseídos en BD marcados como «Legado»
    const seenLegacy = new Set<string>();
    for (const u of this.unlocks()) {
      if (catalogIds.has(u.cosmeticId) || seenLegacy.has(u.cosmeticId)) continue;
      if (u.cosmeticId === 'none' || u.cosmeticId === 'p0') continue;

      const meta = getLegacyCosmeticMeta(u.cosmeticId);
      const inferredSlot: EditorTab =
        meta?.editorSlot ?? (u.slot === 'legacy_frame' || u.slot === 'frame' ? 'frame' : 'color');

      seenLegacy.add(u.cosmeticId);
      entries.push({
        id: u.cosmeticId,
        slot: inferredSlot,
        name: formatLegacyCosmeticName(u.cosmeticId, inferredSlot),
        rarity: 'common',
        sourceType: 'legacy',
        collectionId: null,
        unlocked: true,
        equipped: isEquippedId(u.cosmeticId, inferredSlot),
        isLegacy: true,
        requirementLabel: 'Cosmético guardado previamente (Legado)',
        progress: null,
      });
    }

    return entries;
  }

  async equipSingleReward(
    item: Pick<RewardCatalogEntry, 'id' | 'slot'>,
    options?: EquipCosmeticsOptions
  ): Promise<EquipCosmeticsResult> {
    const eq = this.equipped();
    const next = {
      color: eq.color || 'color_gris_acero',
      texture: eq.texture ?? null,
      frame: eq.frame || 'none',
      banner: eq.banner ?? null,
      title: eq.title ?? null,
    };

    switch (item.slot) {
      case 'color':
        next.color = item.id;
        next.banner = null;
        break;
      case 'texture':
        next.texture = item.id;
        next.banner = null;
        break;
      case 'frame':
        next.frame = item.id;
        break;
      case 'banner':
        next.banner = item.id;
        break;
      case 'title':
        next.title = item.id;
        break;
    }

    return this.equipCosmetics(next, options);
  }

  async markUnlocksSeen(
    cosmeticIds: string[] | null,
    markMigrationSummary = false
  ): Promise<void> {
    const idSet = new Set(cosmeticIds ?? []);
    if (markMigrationSummary) {
      this.migrationSummaryPending.set(false);
      this.migrationUnlocks.set([]);
    }
    if (idSet.size > 0) {
      this.unseenUnlocks.update((list) => list.filter((u) => !idSet.has(u.id)));
    } else if (!markMigrationSummary) {
      this.unseenUnlocks.set([]);
    }

    if (
      this.usingLegacyFallback() ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      return;
    }

    try {
      await this.sb.rpc('mark_unlocks_seen', {
        p_cosmetic_ids: cosmeticIds && cosmeticIds.length > 0 ? cosmeticIds : null,
        p_mark_migration_summary: markMigrationSummary,
      });
    } catch {
      // No bloquear el cierre del modal por fallo transitorio de red
    }
  }

  reconcileWorkoutXpAward(award: WorkoutXpAwardResult): void {
    this.rankSvc.athleteRank.set({
      xpTotal: award.xpTotal,
      rankLevel: award.rankLevel,
      daysXp: award.daysXp,
      setsXp: award.setsXp,
      progressXp: award.progressXp,
    });

    const newUnlocks = Array.isArray(award.newUnlocks) ? award.newUnlocks : [];
    if (newUnlocks.length === 0) return;

    const nowIso = new Date().toISOString();
    const existingIds = new Set(this.unlocks().map((u) => u.cosmeticId));
    const added: UserCosmeticUnlock[] = [];
    for (const u of newUnlocks) {
      if (!existingIds.has(u.id)) {
        added.push({
          cosmeticId: u.id,
          slot: u.slot,
          unlockSource: u.unlockSource ?? u.sourceType,
          unlockedAt: nowIso,
          seenAt: null,
        });
      }
    }
    if (added.length > 0) {
      this.unlocks.update((curr) => [...curr, ...added]);
    }

    const unseenIds = new Set(this.unseenUnlocks().map((u) => u.id));
    const addedUnseen = newUnlocks.filter((u) => !unseenIds.has(u.id));
    if (addedUnseen.length > 0) {
      this.unseenUnlocks.update((curr) => [...curr, ...addedUnseen]);
    }
  }

  async load(userId?: string): Promise<void> {
    const id = userId ?? this.auth.user()?.id;
    if (!id) return;

    this.loading.set(true);

    // 1. Hidratar desde caché offline local primero
    const cached = await this.readCache(id);
    if (cached?.equipped) {
      this.equipped.set(cached.equipped);
    }
    if (cached?.unlocks?.length) {
      this.unlocks.set(cached.unlocks);
    }
    if (typeof cached?.isCoach === 'boolean') {
      this.isCoach.set(cached.isCoach);
    }

    await this.rankSvc.load(id);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.isOfflineSnapshot.set(true);
      this.loading.set(false);
      return;
    }

    try {
      const { data, error } = await this.sb.rpc('get_progression_snapshot');

      if (!error && data) {
        const snap = data as ProgressionSnapshot;
        this.usingLegacyFallback.set(false);
        this.isOfflineSnapshot.set(false);

        if (snap.rank) {
          this.rankSvc.athleteRank.set(snap.rank);
        }

        const role = this.auth.profile()?.role;
        const coachFlag = role === 'coach';
        this.isCoach.set(coachFlag);

        const resolvedEquipped = this.normalizeEquipped(snap.equipped);
        const resolvedUnlocks = Array.isArray(snap.unlocks) ? snap.unlocks : [];

        this.equipped.set(resolvedEquipped);
        this.unlocks.set(resolvedUnlocks);
        this.unseenUnlocks.set(Array.isArray(snap.unseenUnlocks) ? snap.unseenUnlocks : []);
        this.migrationSummaryPending.set(Boolean(snap.migrationSummaryPending));
        this.migrationUnlocks.set(Array.isArray(snap.migrationUnlocks) ? snap.migrationUnlocks : []);

        await this.writeCache(id, {
          equipped: resolvedEquipped,
          unlocks: resolvedUnlocks,
          isCoach: coachFlag,
        });
        return;
      }

      // Fallback si sprint17a aún no está aplicada en BD (o error recuperable de función ausente)
      if (this.isMissingRpcError(error)) {
        await this.loadLegacyFallback(id);
        return;
      }

      // Otro error de red: mantener caché local
      this.isOfflineSnapshot.set(true);
    } catch {
      this.isOfflineSnapshot.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  async equipCosmetics(
    next: {
      color: string;
      texture: string | null;
      frame: string;
      banner: string | null;
      title?: string | null;
    },
    options?: EquipCosmeticsOptions
  ): Promise<EquipCosmeticsResult> {
    const userId = this.auth.user()?.id;
    if (!userId) {
      throw new Error('No autenticado');
    }

    const requireServer = Boolean(options?.requireServerConfirmation);

    const normalized: EquippedCosmetics = {
      color: next.color && next.color !== 'none' ? next.color : 'color_gris_acero',
      texture: next.texture && next.texture !== 'none' ? next.texture : null,
      frame: next.frame || 'none',
      banner: next.banner && next.banner !== 'none' ? next.banner : null,
      title: next.title !== undefined ? next.title : this.equipped().title,
      legacyColor: null,
      legacyPattern: null,
    };

    const previous = this.equipped();

    if (!this.isCoach()) {
      const checks: Array<{ nextVal: string | null; prevVal: string | null }> = [
        { nextVal: normalized.color, prevVal: previous.color },
        { nextVal: normalized.texture, prevVal: previous.texture },
        { nextVal: normalized.frame, prevVal: previous.frame },
        { nextVal: normalized.banner, prevVal: previous.banner },
        { nextVal: normalized.title, prevVal: previous.title },
      ];
      for (const { nextVal, prevVal } of checks) {
        if (nextVal && nextVal !== 'none' && nextVal !== prevVal && !this.isUnlocked(nextVal)) {
          throw new Error(`Elemento bloqueado: ${nextVal}`);
        }
      }
    }

    // Sin sprint17a en servidor: nunca fingir un guardado ni encolar un RPC que fallará al reconectar
    if (this.usingLegacyFallback()) {
      throw new Error(MISSING_SPRINT17A_EQUIP_MSG);
    }

    // Modo offline
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (requireServer) {
        throw new Error(SERVER_CONFIRM_OFFLINE_MSG);
      }
      this.equipped.set(normalized);
      await this.writeCache(userId, {
        equipped: normalized,
        unlocks: this.unlocks(),
        isCoach: this.isCoach(),
      });
      await this.syncQueue.enqueue('cosmetic_equip', {
        color: normalized.color,
        texture: normalized.texture ?? '',
        frame: normalized.frame,
        banner: normalized.banner ?? '',
        title: normalized.title ?? '',
      });
      this.isOfflineSnapshot.set(true);
      return { equipped: normalized, queuedOffline: true };
    }

    try {
      const { data, error } = await this.sb.rpc('equip_cosmetics', {
        p_color: normalized.color,
        p_texture: normalized.texture ?? '',
        p_frame: normalized.frame,
        p_banner: normalized.banner ?? '',
        p_title: normalized.title ?? '',
      });

      if (!error) {
        const serverEquipped = this.normalizeEquipped((data as EquippedCosmetics) ?? normalized);
        this.equipped.set(serverEquipped);
        await this.writeCache(userId, {
          equipped: serverEquipped,
          unlocks: this.unlocks(),
          isCoach: this.isCoach(),
        });
        await this.auth.loadProfile(userId);
        return { equipped: serverEquipped, queuedOffline: false };
      }

      // Sin sprint17a aplicada en BD: no simular guardado ni ensuciar la cola ni la caché local
      if (this.isMissingRpcError(error)) {
        this.usingLegacyFallback.set(true);
        this.equipped.set(previous);
        throw new Error(MISSING_SPRINT17A_EQUIP_MSG);
      }

      // Error de permisos o validación en servidor -> mantener estado previo intacto
      this.equipped.set(previous);
      throw error;
    } catch (err) {
      const msg = String((err as any)?.message ?? err ?? '').toLowerCase();
      const isNetworkErr =
        msg.includes('failed to fetch') ||
        msg.includes('networkerror') ||
        msg.includes('network request failed') ||
        msg.includes('load failed');

      if (isNetworkErr && !this.usingLegacyFallback() && !requireServer) {
        this.equipped.set(normalized);
        await this.writeCache(userId, {
          equipped: normalized,
          unlocks: this.unlocks(),
          isCoach: this.isCoach(),
        });
        await this.syncQueue.enqueue('cosmetic_equip', {
          color: normalized.color,
          texture: normalized.texture ?? '',
          frame: normalized.frame,
          banner: normalized.banner ?? '',
          title: normalized.title ?? '',
        });
        this.isOfflineSnapshot.set(true);
        return { equipped: normalized, queuedOffline: true };
      }

      this.equipped.set(previous);
      if (isNetworkErr && requireServer) {
        throw new Error(SERVER_CONFIRM_OFFLINE_MSG);
      }
      throw err;
    }
  }

  private async loadLegacyFallback(userId: string): Promise<void> {
    this.usingLegacyFallback.set(true);
    this.isOfflineSnapshot.set(false);
    this.unseenUnlocks.set([]);
    this.migrationSummaryPending.set(false);
    this.migrationUnlocks.set([]);

    const { data: prof } = await this.sb
      .from('profiles')
      .select('role, equipped_frame, unlocked_frames, banner_color, banner_pattern, unlocked_banners')
      .eq('id', userId)
      .maybeSingle();

    const coachFlag = prof?.role === 'coach';
    this.isCoach.set(coachFlag);

    const nowIso = new Date().toISOString();
    const unlocksMap = new Map<string, UserCosmeticUnlock>();

    // Sin sprint17a en servidor: NO inventar desbloqueos de rango ni hitos.
    // Solo preservar ítems reales ya guardados en profiles como «Legado».
    const legacyFrames: string[] = [
      ...(Array.isArray(prof?.unlocked_frames) ? prof.unlocked_frames : []),
      ...(prof?.equipped_frame && prof.equipped_frame !== 'none' ? [prof.equipped_frame] : []),
    ];
    for (const fid of legacyFrames) {
      if (fid && fid !== 'none' && !unlocksMap.has(fid)) {
        unlocksMap.set(fid, {
          cosmeticId: fid,
          slot: 'legacy_frame',
          unlockSource: 'legacy_import',
          unlockedAt: nowIso,
          seenAt: nowIso,
        });
      }
    }

    const legacyBanners: string[] = [
      ...(Array.isArray(prof?.unlocked_banners) ? prof.unlocked_banners : []),
      ...(prof?.banner_color ? [prof.banner_color] : []),
      ...(prof?.banner_pattern && prof.banner_pattern !== 'p0' ? [prof.banner_pattern] : []),
    ];
    for (const bid of legacyBanners) {
      if (bid && bid !== 'p0' && !unlocksMap.has(bid)) {
        unlocksMap.set(bid, {
          cosmeticId: bid,
          slot: 'legacy_banner',
          unlockSource: 'legacy_import',
          unlockedAt: nowIso,
          seenAt: nowIso,
        });
      }
    }

    const rawColor = prof?.banner_color ?? null;
    const isPresetBanner = Boolean(rawColor && rawColor.startsWith('banner_'));
    const resolvedEquipped: EquippedCosmetics = {
      color: !isPresetBanner && rawColor ? rawColor : 'color_gris_acero',
      texture: prof?.banner_pattern && prof.banner_pattern !== 'p0' ? prof.banner_pattern : null,
      frame: prof?.equipped_frame ?? 'none',
      banner: isPresetBanner ? rawColor : null,
      title: null,
      legacyColor: !isPresetBanner ? rawColor : null,
      legacyPattern: prof?.banner_pattern ?? null,
    };

    const resolvedUnlocks = Array.from(unlocksMap.values());
    this.equipped.set(resolvedEquipped);
    this.unlocks.set(resolvedUnlocks);

    await this.writeCache(userId, {
      equipped: resolvedEquipped,
      unlocks: resolvedUnlocks,
      isCoach: coachFlag,
    });
  }

  private normalizeEquipped(raw?: Partial<EquippedCosmetics> | null): EquippedCosmetics {
    if (!raw) return { ...DEFAULT_EQUIPPED };
    const hasNewSystemChoice = Boolean(
      (raw.color && raw.color !== 'color_gris_acero') || raw.texture || raw.banner
    );
    const color =
      raw.color && raw.color !== 'color_gris_acero'
        ? raw.color
        : raw.legacyColor && !raw.banner
          ? raw.legacyColor
          : raw.color || 'color_gris_acero';
    const texture =
      raw.texture !== undefined && raw.texture !== null
        ? raw.texture
        : !hasNewSystemChoice && raw.legacyPattern && raw.legacyPattern !== 'p0'
          ? raw.legacyPattern
          : null;

    return {
      color,
      texture: texture && texture !== 'none' ? texture : null,
      frame: raw.frame || 'none',
      banner: raw.banner && raw.banner !== 'none' ? raw.banner : null,
      title: raw.title && raw.title !== 'none' ? raw.title : null,
      legacyColor: raw.legacyColor ?? null,
      legacyPattern: raw.legacyPattern ?? null,
    };
  }

  private isMissingRpcError(error: any): boolean {
    if (!error) return false;
    const code = String(error.code ?? '');
    const msg = String(error.message ?? '').toLowerCase();
    return (
      code === '42883' ||
      code === 'PGRST202' ||
      msg.includes('could not find the function') ||
      msg.includes('does not exist')
    );
  }

  private async readCache(userId: string): Promise<{
    equipped?: EquippedCosmetics;
    unlocks?: UserCosmeticUnlock[];
    isCoach?: boolean;
  } | null> {
    try {
      const entry = await this.offlineStorage.getItem<any>('progression_cache', userId);
      return entry ?? null;
    } catch {
      return null;
    }
  }

  private async writeCache(
    userId: string,
    patch: { equipped: EquippedCosmetics; unlocks: UserCosmeticUnlock[]; isCoach: boolean }
  ): Promise<void> {
    try {
      const existing = (await this.offlineStorage.getItem<any>('progression_cache', userId)) ?? {};
      await this.offlineStorage.updateItem('progression_cache', {
        ...existing,
        userId,
        cachedAt: Date.now(),
        equipped: patch.equipped,
        unlocks: patch.unlocks,
        isCoach: patch.isCoach,
      });
    } catch {
      // Ignorar si IndexedDB no está disponible
    }
  }
}

