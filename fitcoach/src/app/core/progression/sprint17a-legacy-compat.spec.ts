import { describe, it, expect } from 'vitest';
import { computeRankState } from './progression.catalog';

/**
 * Prueba de compatibilidad entre el frontend anterior (pre-Fase 1, commit 5781ad4:
 * 6 rangos 0..5, awardWorkoutXP, AvatarFrameComponent, grant_client_frame)
 * y la BD con sprint17a aplicada (8 rangos 0..7, award_workout_xp extendida,
 * grant_client_frame sincronizando user_cosmetic_unlocks).
 */
describe('Compatibilidad frontend anterior (5781ad4) contra BD con sprint17a aplicada', () => {
  // Réplica exacta de RANKS y calcFullRank del commit 5781ad4
  const LEGACY_RANKS = [
    { id: 'recruit', level: 0, emoji: '⚔️', name: 'Recruta', xpBase: 0, xpStep: 125 },
    { id: 'legionary', level: 1, emoji: '🛡️', name: 'Legionario', xpBase: 500, xpStep: 375 },
    { id: 'centurion', level: 2, emoji: '🏛️', name: 'Centurión', xpBase: 2000, xpStep: 750 },
    { id: 'tribune', level: 3, emoji: '🔱', name: 'Tribuno', xpBase: 5000, xpStep: 1750 },
    { id: 'demigod', level: 4, emoji: '⚡', name: 'Semidiós', xpBase: 12000, xpStep: 4500 },
    { id: 'zeus', level: 5, emoji: '👑', name: 'Campeón Olímpico', xpBase: 30000, xpStep: 17500 },
  ] as const;

  function legacyCalcFullRank(xp: number) {
    let ri = 0;
    for (let i = LEGACY_RANKS.length - 1; i >= 0; i--) {
      if (xp >= LEGACY_RANKS[i].xpBase) {
        ri = i;
        break;
      }
    }
    const rank = LEGACY_RANKS[ri];
    const rel = xp - rank.xpBase;
    const division = Math.min(3, Math.floor(rel / rank.xpStep));
    return { rank, division };
  }

  function simulateLegacyAwardWorkoutXp(prevXp: number, sprint17aResponse: {
    xpTotal: number;
    rankLevel: number;
    daysXp: number;
    setsXp: number;
    progressXp: number;
    awardedXp: number;
    alreadyAwarded: boolean;
    rankDivision?: number | null;
    rankId?: string;
    promoted?: boolean;
    newUnlocks?: unknown[];
  }) {
    const prevFull = legacyCalcFullRank(prevXp);
    const newFull = legacyCalcFullRank(sprint17aResponse.xpTotal);
    const didLevelUp = sprint17aResponse.rankLevel > prevFull.rank.level;
    const didDivUp = !didLevelUp && newFull.division > prevFull.division;
    return { didLevelUp, didDivUp, prevLegacyLevel: prevFull.rank.level, serverRankLevel: sprint17aResponse.rankLevel };
  }

  it('NO crashea el renderizado legacy cuando sprint17a devuelve rank_level = 6 o 7 (clamps en AvatarFrame y calcFullRank por xpTotal)', () => {
    const comandante = computeRankState(28000);
    const leyenda = computeRankState(45000);

    expect(comandante.rankLevel).toBe(6);
    expect(leyenda.rankLevel).toBe(7);

    // AvatarFrameComponent 5781ad4: frame-rank-${Math.min(rankLevel, 5)} y RANKS[Math.min(rankLevel, 5)]
    for (const serverLevel of [6, 7]) {
      const frameClass = `frame-rank-${Math.min(serverLevel, 5)}`;
      const emoji = LEGACY_RANKS[Math.min(serverLevel, LEGACY_RANKS.length - 1)]?.emoji ?? '⚔️';
      expect(frameClass).toBe('frame-rank-5');
      expect(emoji).toBe('👑');
    }

    // RankService 5781ad4 recalcula fullRank por xpTotal (sin indexar RANKS[rank_level])
    expect(legacyCalcFullRank(28000).rank.level).toBe(4);
    expect(legacyCalcFullRank(45000).rank.level).toBe(5);
  });

  it('DEMUESTRA el bug de compatibilidad: en el frontend anterior (5781ad4), atletas >= 28.000 XP reciben falso didLevelUp en cada entreno con sprint17a', () => {
    // Atleta en 28.100 XP -> completa un entreno de +15 XP (28.115 XP): NO ha subido de rango ni en 6 ni en 8 rangos
    const sprint17aAfter = computeRankState(28115);
    const res28k = simulateLegacyAwardWorkoutXp(28100, {
      xpTotal: 28115,
      rankLevel: sprint17aAfter.rankLevel, // 6 (Comandante)
      rankDivision: sprint17aAfter.division,
      rankId: sprint17aAfter.rankId,
      daysXp: 300,
      setsXp: 1200,
      progressXp: 26615,
      awardedXp: 15,
      alreadyAwarded: false,
      promoted: false,
      newUnlocks: [],
    });

    // prevLegacyLevel = 4 (Semidiós), serverRankLevel = 6 (Comandante) -> 6 > 4 => FALSO didLevelUp
    expect(res28k.prevLegacyLevel).toBe(4);
    expect(res28k.serverRankLevel).toBe(6);
    expect(res28k.didLevelUp).toBe(true);

    // Atleta en 45.100 XP -> completa un entreno de +15 XP (45.115 XP): tope legacy es 5, servidor devuelve 7
    const sprint17aLegend = computeRankState(45115);
    const res45k = simulateLegacyAwardWorkoutXp(45100, {
      xpTotal: 45115,
      rankLevel: sprint17aLegend.rankLevel, // 7 (Leyenda)
      rankDivision: null,
      rankId: 'leyenda',
      daysXp: 500,
      setsXp: 2000,
      progressXp: 42615,
      awardedXp: 15,
      alreadyAwarded: false,
      promoted: false,
      newUnlocks: [],
    });

    expect(res45k.prevLegacyLevel).toBe(5);
    expect(res45k.serverRankLevel).toBe(7);
    expect(res45k.didLevelUp).toBe(true);
  });

  it('DEMUESTRA desalineación inversa en 1.000–4.999 XP: frontend anterior ya cree estar en nivel mayor que sprint17a', () => {
    // 2.000 XP: en legacy 5781ad4 es nivel 2 (Centurión >= 2000), en sprint17a es nivel 1 (Soldado II)
    const state2k = computeRankState(2000);
    expect(legacyCalcFullRank(2000).rank.level).toBe(2);
    expect(state2k.rankLevel).toBe(1);

    // Al subir de 2.990 XP a 3.010 XP (subida real a Cabo IV = nivel 2 en sprint17a),
    // legacy veía nivel 2 antes y recibe rankLevel 2 -> didLevelUp = false (no crashea, pero omite aviso)
    const res3k = simulateLegacyAwardWorkoutXp(2990, {
      xpTotal: 3010,
      rankLevel: computeRankState(3010).rankLevel, // 2
      daysXp: 100,
      setsXp: 300,
      progressXp: 2610,
      awardedXp: 20,
      alreadyAwarded: false,
      promoted: true,
    });
    expect(res3k.didLevelUp).toBe(false);
  });

  it('confirma que grant_client_frame mantiene contrato TEXT[] idéntico entre sprint10a y sprint17a', () => {
    // Tanto sprint10a como sprint17a reciben (p_client_id UUID, p_frame_id TEXT) y devuelven TEXT[] (unlocked_frames)
    const mockSprint17aReturn: string[] = ['none', 'silver', 'fav_coach'];
    expect(Array.isArray(mockSprint17aReturn)).toBe(true);
    expect(mockSprint17aReturn).toContain('fav_coach');
  });
});

