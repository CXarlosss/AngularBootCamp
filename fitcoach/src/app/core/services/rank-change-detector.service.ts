// src/app/core/services/rank-change-detector.service.ts

import { Injectable, inject, effect } from '@angular/core';
import { UnlockCelebrationService } from '../../shared/services/unlock-celebration/unlock-celebration.service';
import { RankService } from './rank.service';
import { ProgressionService } from './progression.service';
import { SyncQueueService } from './sync-queue.service';
import {
  CosmeticRarity,
  RankId,
  UnseenCosmeticSummary,
  WorkoutXpAwardResult,
} from '../progression/progression.models';

@Injectable({ providedIn: 'root' })
export class RankChangeDetectorService {
  private readonly rankSvc = inject(RankService);
  private readonly progression = inject(ProgressionService);
  private readonly celebration = inject(UnlockCelebrationService);
  private readonly syncQueue = inject(SyncQueueService);

  private initialized = false;
  private initializedUserId: string | null = null;
  private lastAwardHandled: WorkoutXpAwardResult | null = null;

  constructor() {
    // Reaccionar a promociones confirmadas en servidor tras sincronizar un entrenamiento
    effect(() => {
      const award = this.syncQueue.lastWorkoutXpAward();
      if (!award || award === this.lastAwardHandled) return;
      this.lastAwardHandled = award;
      this.handleWorkoutAward(award);
    });
  }

  /**
   * Carga snapshot autoritativo de servidor y muestra:
   * - Un ÚNICO modal resumen si la migración retroactiva está pendiente (sin cascada).
   * - Un ÚNICO modal de Ascenso agrupado si existen desbloqueos reales sin ver.
   * Sin sprint17a no inventa modales ni desbloqueos.
   */
  async initialize(userId?: string): Promise<void> {
    const resolvedId = userId ?? null;
    if (this.initialized && (!resolvedId || this.initializedUserId === resolvedId)) {
      return;
    }
    if (this.initialized && resolvedId && this.initializedUserId !== resolvedId) {
      this.celebration.resetSessionGuards();
      this.lastAwardHandled = null;
    }
    this.initialized = true;
    this.initializedUserId = resolvedId;

    await this.progression.load(resolvedId ?? undefined);
    this.evaluateServerSnapshot();
  }

  evaluateServerSnapshot(): void {
    // Sin sprint17a aplicada en BD: no mostrar modales ni desbloqueos inventados
    if (this.progression.usingLegacyFallback()) return;

    const full = this.rankSvc.fullRank();
    const rank = full?.rank;
    const rankLabel = this.rankSvc.formatRankLabel(full);
    const xpTotal = this.rankSvc.athleteRank()?.xpTotal ?? 0;

    // Prioridad 1: ÚNICO modal resumen de migración (jamás cascada con unseenUnlocks)
    if (this.progression.migrationSummaryPending()) {
      const migRewards = this.progression.migrationUnlocks();
      if (migRewards.length > 0) {
        this.celebration.celebrate({
          id: `migration_summary_${rank?.id ?? 'recluta'}_${migRewards.length}`,
          kind: 'migration_summary',
          type: 'migration',
          name: rankLabel,
          emoji: rank?.symbol ?? '★',
          rarity: this.tierToRarity(rank?.id),
          rankId: rank?.id ?? 'recluta',
          rankLabel,
          divLabel: full?.divLabel ?? null,
          xpTotal,
          description:
            'Tu XP y tus cosméticos anteriores («Legado») siguen intactos. Estas son las recompensas que ya te corresponden por tu rango actual.',
          migrationRewards: migRewards,
          unseenIds: migRewards.map((r) => r.id),
        });
      }
      return;
    }

    // Prioridad 2: desbloqueos reales no vistos -> agrupados en UN solo modal de Ascenso
    const unseen = this.progression.unseenUnlocks();
    if (unseen.length > 0) {
      this.openSinglePromotionModal({
        rankId: rank?.id ?? 'recluta',
        rankLabel,
        rankSymbol: rank?.symbol ?? '★',
        divLabel: full?.divLabel ?? null,
        xpTotal,
        rewards: unseen,
      });
    }
  }

  handleWorkoutAward(award: WorkoutXpAwardResult): void {
    if (award.alreadyAwarded) return;
    this.progression.reconcileWorkoutXpAward(award);

    // Si el modal resumen de migración está pendiente o abierto, no lanzar cascada encima
    if (
      this.progression.migrationSummaryPending() ||
      this.celebration.activeUnlock()?.kind === 'migration_summary'
    ) {
      return;
    }

    const rewards = Array.isArray(award.newUnlocks) ? award.newUnlocks : [];
    if (!award.promoted && rewards.length === 0) return;

    const full = this.rankSvc.fullRank();
    const rank = full?.rank;
    const rankLabel = this.rankSvc.formatRankLabel(full);

    this.openSinglePromotionModal({
      rankId: award.rankId ?? rank?.id ?? 'recluta',
      rankLabel,
      rankSymbol: rank?.symbol ?? '★',
      divLabel: full?.divLabel ?? null,
      xpTotal: award.xpTotal,
      rewards,
      isPromotion: Boolean(award.promoted),
    });
  }

  private openSinglePromotionModal(params: {
    rankId: RankId;
    rankLabel: string;
    rankSymbol: string;
    divLabel: string | null;
    xpTotal: number;
    rewards: UnseenCosmeticSummary[];
    isPromotion?: boolean;
  }): void {
    const ordered = [...params.rewards].sort((a, b) => this.rewardPriority(b) - this.rewardPriority(a));
    const primaryReward = ordered[0] ?? null;
    const extraRewards = ordered.slice(1);
    const idsKey = ordered.map((r) => r.id).sort().join(',');

    this.celebration.celebrate({
      id: `ascenso_${params.rankId}_${params.divLabel ?? 'max'}_${idsKey || params.xpTotal}`,
      kind: 'promotion',
      type: 'rank',
      name: params.rankLabel,
      emoji: params.rankSymbol,
      rarity: primaryReward?.rarity ?? this.tierToRarity(params.rankId),
      rankId: params.rankId,
      rankLabel: params.rankLabel,
      divLabel: params.divLabel,
      xpTotal: params.xpTotal,
      description:
        params.isPromotion === false && primaryReward
          ? `Has desbloqueado ${primaryReward.name} por tu constancia entrenando.`
          : `Has alcanzado ${params.rankLabel}.`,
      primaryReward,
      extraRewards,
      unseenIds: ordered.map((r) => r.id),
    });
  }

  private rewardPriority(item: UnseenCosmeticSummary): number {
    const slotScore: Record<UnseenCosmeticSummary['slot'], number> = {
      banner: 5,
      frame: 4,
      title: 3,
      texture: 2,
      color: 1,
    };
    const rarityScore: Record<CosmeticRarity, number> = {
      legendary: 40,
      epic: 30,
      rare: 20,
      common: 10,
    };
    return (rarityScore[item.rarity] ?? 0) + (slotScore[item.slot] ?? 0);
  }

  private tierToRarity(tierId?: string): CosmeticRarity {
    const map: Record<string, CosmeticRarity> = {
      recluta: 'common',
      soldado: 'common',
      cabo: 'rare',
      sargento: 'rare',
      teniente: 'epic',
      capitan: 'epic',
      comandante: 'epic',
      leyenda: 'legendary',
    };
    return (tierId && map[tierId]) || 'common';
  }

  reset(): void {
    this.initialized = false;
    this.initializedUserId = null;
    this.lastAwardHandled = null;
    this.celebration.resetSessionGuards();
  }
}
