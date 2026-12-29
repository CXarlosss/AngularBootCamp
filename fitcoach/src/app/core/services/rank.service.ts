import { Injectable, inject, signal, computed } from '@angular/core';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';
import { OfflineStorageService } from './offline-storage.service';
import {
  COSMETIC_CATALOG,
  DIVISION_LABELS,
  PROGRESSION_RANKS,
  computeRankState,
} from '../progression/progression.catalog';
import {
  CosmeticCatalogItem,
  DivisionIndex,
  DivisionLabel,
  RankId,
  RankTierDef,
  WorkoutXpAwardResult,
} from '../progression/progression.models';

export interface RankDef extends RankTierDef {
  /** Símbolo de rango (alias retrocompatible de `symbol`) */
  readonly emoji: string;
  /** Alias retrocompatible de `xpStart` */
  readonly xpBase: number;
  /** Subtítulo corto descriptivo del rango */
  readonly title: string;
  /** Frase motivacional */
  readonly quote: string;
}

export interface AthleteRank {
  xpTotal: number;
  rankLevel: number;
  rankDivision?: DivisionIndex | null;
  rankId?: RankId;
  daysXp: number;
  setsXp: number;
  progressXp: number;
}

export interface FullRank {
  rank: RankDef;
  division: DivisionIndex | null;   // 0-3 (IV..I) o null para Leyenda
  divLabel: DivisionLabel | null;   // 'IV','III','II','I' o null para Leyenda
  hasDivisions: boolean;
  pct: number;                      // % dentro de la división actual (100 en Leyenda)
  xpToNext: number;
  nextLabel: string | null;
}

interface CachedProgressionEntry {
  userId: string;
  cachedAt: number;
  rank: AthleteRank;
}

const RANK_COPY: Record<RankId, { title: string; quote: string }> = {
  recluta:    { title: 'Rango I · Inicio de carrera',    quote: 'Cada repetición construye el hábito.' },
  soldado:    { title: 'Rango II · Disciplina activa',   quote: 'La constancia convierte el esfuerzo en fuerza.' },
  cabo:       { title: 'Rango III · Temple de acero',    quote: 'Control en cada serie, precisión en cada carga.' },
  sargento:   { title: 'Rango IV · Forja de carácter',   quote: 'El progreso real se gana sesión a sesión.' },
  teniente:   { title: 'Rango V · Vanguardia atlética',  quote: 'Tu estándar marca el ritmo de cada entrenamiento.' },
  capitan:    { title: 'Rango VI · Dominio total',       quote: 'Liderazgo demostrado bajo la barra.' },
  comandante: { title: 'Rango VII · Élite táctica',      quote: 'Consistencia implacable en la zona alta.' },
  leyenda:    { title: 'Rango VIII · Cima sin divisiones', quote: 'Referente absoluto de disciplina y progreso.' },
};

export const DIVISIONS: readonly DivisionLabel[] = DIVISION_LABELS;

export const RANKS: readonly RankDef[] = PROGRESSION_RANKS.map((tier) => ({
  ...tier,
  emoji: tier.symbol,
  xpBase: tier.xpStart,
  title: RANK_COPY[tier.id].title,
  quote: RANK_COPY[tier.id].quote,
}));

export function formatRankLabel(full: Pick<FullRank, 'rank' | 'divLabel'> | null | undefined): string {
  if (!full) return 'Recluta IV';
  return full.divLabel ? `${full.rank.name} ${full.divLabel}` : full.rank.name;
}

@Injectable({ providedIn: 'root' })
export class RankService {
  private sb = inject(SupabaseService).client;
  private auth = inject(AuthService);
  private offlineStorage = inject(OfflineStorageService);

  athleteRank = signal<AthleteRank | null>(null);
  rankedUp = signal<string | null>(null);
  loading = signal<boolean>(false);
  isOfflineSnapshot = signal<boolean>(false);

  // ─── Computed principal ────────────────────────────────────────────────────

  fullRank = computed<FullRank | null>(() => {
    const ar = this.athleteRank();
    if (!ar) return null;
    return this.calcFullRank(ar.xpTotal);
  });

  // ─── Cálculo (espejo 1:1 de compute_rank_state en servidor) ────────────────

  calcFullRank(xp: number): FullRank {
    const state = computeRankState(xp);
    const rank = RANKS[state.rankLevel] ?? RANKS[0];

    return {
      rank,
      division: state.division,
      divLabel: state.divLabel,
      hasDivisions: state.hasDivisions,
      pct: state.pct,
      xpToNext: state.xpToNext,
      nextLabel: state.nextLabel,
    };
  }

  formatRankLabel(full: Pick<FullRank, 'rank' | 'divLabel'> | null | undefined): string {
    return formatRankLabel(full);
  }

  getRewardsForRank(rankLevel: number): readonly CosmeticCatalogItem[] {
    return COSMETIC_CATALOG
      .filter((item) => item.sourceType === 'rank' && item.requiredRankLevel === rankLevel)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  // ─── Load (funciona sin sprint17a y sin conexión) ──────────────────────────

  async load(userId?: string): Promise<void> {
    const id = userId ?? this.auth.user()?.id;
    if (!id) {
      return;
    }

    this.loading.set(true);

    // 1. Hidratar desde caché offline local primero para respuesta instantánea sin red
    const cached = await this.readCachedRank(id);
    if (cached && !this.athleteRank()) {
      this.athleteRank.set(cached);
    }

    // 2. Si estamos sin conexión, conservar caché (o fallback seguro 0 XP) sin fallar
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.isOfflineSnapshot.set(true);
      if (!this.athleteRank()) {
        this.athleteRank.set(this.normalizeRank({ xpTotal: 0, daysXp: 0, setsXp: 0, progressXp: 0 }));
      }
      this.loading.set(false);
      return;
    }

    try {
      // Consultar solo columnas base existentes desde sprint11a (funciona con o sin sprint17a)
      const { data, error } = await this.sb
        .from('athlete_ranks')
        .select('xp_total, rank_level, days_xp, sets_xp, progress_xp')
        .eq('client_id', id)
        .maybeSingle();

      if (error) {
        this.handleNetworkFallback(cached);
        return;
      }

      if (data) {
        const normalized = this.normalizeRank({
          xpTotal: data.xp_total ?? 0,
          daysXp: data.days_xp ?? 0,
          setsXp: data.sets_xp ?? 0,
          progressXp: data.progress_xp ?? 0,
        });
        this.athleteRank.set(normalized);
        this.isOfflineSnapshot.set(false);
        await this.writeCachedRank(id, normalized);
        return;
      }

      // No existe fila aún: inicializar vía RPC existente desde sprint11a
      const { data: rpcData, error: rpcError } = await this.sb.rpc('get_or_create_athlete_rank');
      if (rpcError) {
        this.handleNetworkFallback(cached);
        return;
      }

      const rankPayload = rpcData as Partial<AthleteRank> | null;
      const normalized = this.normalizeRank({
        xpTotal: rankPayload?.xpTotal ?? 0,
        daysXp: rankPayload?.daysXp ?? 0,
        setsXp: rankPayload?.setsXp ?? 0,
        progressXp: rankPayload?.progressXp ?? 0,
      });
      this.athleteRank.set(normalized);
      this.isOfflineSnapshot.set(false);
      await this.writeCachedRank(id, normalized);
    } catch {
      this.handleNetworkFallback(cached);
    } finally {
      this.loading.set(false);
    }
  }

  async getAthleteRank(clientId: string): Promise<AthleteRank | null> {
    try {
      const { data, error } = await this.sb
        .from('athlete_ranks')
        .select('xp_total, rank_level, days_xp, sets_xp, progress_xp')
        .eq('client_id', clientId)
        .maybeSingle();

      if (error || !data) return null;

      return this.normalizeRank({
        xpTotal: data.xp_total ?? 0,
        daysXp: data.days_xp ?? 0,
        setsXp: data.sets_xp ?? 0,
        progressXp: data.progress_xp ?? 0,
      });
    } catch {
      return null;
    }
  }

  // ─── Award Workout XP (compatible con payload pre y post sprint17a) ────────

  async awardWorkoutXP(workoutLogId: string): Promise<void> {
    const userId = this.auth.user()?.id;
    if (!userId) {
      return;
    }

    if (!this.athleteRank()) {
      await this.load(userId);
    }

    const cur = this.athleteRank();
    const prevFull = cur ? this.calcFullRank(cur.xpTotal) : null;

    const { data, error } = await this.sb.rpc('award_workout_xp', {
      p_workout_log_id: workoutLogId,
    });

    if (error || !data) {
      return;
    }

    const payload = data as Partial<WorkoutXpAwardResult>;
    const normalized = this.normalizeRank({
      xpTotal: payload.xpTotal ?? cur?.xpTotal ?? 0,
      daysXp: payload.daysXp ?? cur?.daysXp ?? 0,
      setsXp: payload.setsXp ?? cur?.setsXp ?? 0,
      progressXp: payload.progressXp ?? cur?.progressXp ?? 0,
    });

    this.athleteRank.set(normalized);
    this.isOfflineSnapshot.set(false);
    await this.writeCachedRank(userId, normalized);

    if (prevFull && !payload.alreadyAwarded && (payload.awardedXp ?? 0) > 0) {
      const newFull = this.calcFullRank(normalized.xpTotal);
      const didLevelUp = newFull.rank.level > prevFull.rank.level;
      const didDivUp =
        !didLevelUp &&
        newFull.division !== null &&
        prevFull.division !== null &&
        newFull.division > prevFull.division;

      if (didLevelUp || didDivUp) {
        this.rankedUp.set(formatRankLabel(newFull));
        setTimeout(() => this.rankedUp.set(null), 4000);
      }
    }
  }

  // ─── Helpers privados ──────────────────────────────────────────────────────

  private normalizeRank(raw: {
    xpTotal: number;
    daysXp: number;
    setsXp: number;
    progressXp: number;
  }): AthleteRank {
    const xpTotal = Math.max(0, Math.floor(Number(raw.xpTotal) || 0));
    const state = computeRankState(xpTotal);

    return {
      xpTotal,
      rankLevel: state.rankLevel,
      rankDivision: state.division,
      rankId: state.rankId,
      daysXp: Math.max(0, Math.floor(Number(raw.daysXp) || 0)),
      setsXp: Math.max(0, Math.floor(Number(raw.setsXp) || 0)),
      progressXp: Math.max(0, Math.floor(Number(raw.progressXp) || 0)),
    };
  }

  private handleNetworkFallback(cached: AthleteRank | null): void {
    this.isOfflineSnapshot.set(true);
    if (cached) {
      this.athleteRank.set(cached);
    } else if (!this.athleteRank()) {
      this.athleteRank.set(this.normalizeRank({ xpTotal: 0, daysXp: 0, setsXp: 0, progressXp: 0 }));
    }
  }

  private async readCachedRank(userId: string): Promise<AthleteRank | null> {
    try {
      const entry = await this.offlineStorage.getItem<CachedProgressionEntry>('progression_cache', userId);
      if (entry?.rank && typeof entry.rank.xpTotal === 'number') {
        return this.normalizeRank(entry.rank);
      }
    } catch {
      // Ignorar si IndexedDB no está disponible en el entorno actual
    }
    return null;
  }

  private async writeCachedRank(userId: string, rank: AthleteRank): Promise<void> {
    try {
      await this.offlineStorage.updateItem('progression_cache', {
        userId,
        cachedAt: Date.now(),
        rank,
      });
    } catch {
      // Ignorar si IndexedDB no está disponible
    }
  }
}
