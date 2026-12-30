// src/app/core/progression/cosmetic-visuals.ts
// Definiciones visuales 100% CSS/SVG offline para todos los cosméticos del catálogo + compatibilidad Legado.

import { BANNER_COLORS, BANNER_PATTERNS } from '../../features/client/profile/profile-banner/banner.types';
import { FRAME_CATALOG } from '../../features/client/profile/frame-catalog';
import { CosmeticRarity } from './progression.models';

export interface ColorVisual {
  gradient: string;
  accent: string;
  glow: string;
}

export interface BannerVisual {
  cssClass: string;
  background: string;
  glow: string;
}

export const RANK_COLOR_VISUALS: Record<string, ColorVisual> = {
  color_gris_acero: {
    gradient: 'linear-gradient(135deg, #3F3F46 0%, #27272A 55%, #18181B 100%)',
    accent: '#A1A1AA',
    glow: 'rgba(161, 161, 170, 0.25)',
  },
  color_verde_oliva: {
    gradient: 'linear-gradient(135deg, #526330 0%, #3F4A24 55%, #1A200E 100%)',
    accent: '#A3B86C',
    glow: 'rgba(163, 184, 108, 0.28)',
  },
  color_cromo: {
    gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 52%, #1E293B 100%)',
    accent: '#CBD5E1',
    glow: 'rgba(203, 213, 225, 0.3)',
  },
  color_bronce: {
    gradient: 'linear-gradient(135deg, #C27B43 0%, #7C3F16 55%, #2B1406 100%)',
    accent: '#E8A468',
    glow: 'rgba(232, 164, 104, 0.3)',
  },
  color_plata_lunar: {
    gradient: 'linear-gradient(135deg, #CBD5E1 0%, #64748B 50%, #1E293B 100%)',
    accent: '#F1F5F9',
    glow: 'rgba(241, 245, 249, 0.28)',
  },
  color_oro_real: {
    gradient: 'linear-gradient(135deg, #EAB308 0%, #854D0E 55%, #2E1A04 100%)',
    accent: '#FACC15',
    glow: 'rgba(250, 204, 21, 0.34)',
  },
  color_cian_electrico: {
    gradient: 'linear-gradient(135deg, #0891B2 0%, #6D28D9 60%, #1E1B4B 100%)',
    accent: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.35)',
  },
};

export const TEXTURE_CLASSES: Record<string, string> = {
  texture_malla: 'fc-tex-malla',
  texture_camuflaje_tactico: 'fc-tex-camuflaje',
  texture_metal_cepillado: 'fc-tex-metal-cepillado',
  texture_cuero: 'fc-tex-cuero',
  texture_runas: 'fc-tex-runas',
  texture_filigrana: 'fc-tex-filigrana',
  texture_circuitos: 'fc-tex-circuitos',
};

export const FRAME_VISUALS: Record<string, { cssClass: string; previewGradient: string }> = {
  none: {
    cssClass: 'frame-none',
    previewGradient: 'linear-gradient(135deg, #334155, #18181B)',
  },
  frame_chapa: {
    cssClass: 'fc-frame-chapa',
    previewGradient: 'linear-gradient(135deg, #A1A1AA, #52525B, #3F3F46)',
  },
  frame_placas: {
    cssClass: 'fc-frame-placas',
    previewGradient: 'linear-gradient(135deg, #A3B86C, #3F4A24, #A3B86C)',
  },
  frame_remaches: {
    cssClass: 'fc-frame-remaches',
    previewGradient: 'linear-gradient(135deg, #E2E8F0, #64748B, #CBD5E1)',
  },
  frame_hachas: {
    cssClass: 'fc-frame-hachas',
    previewGradient: 'linear-gradient(135deg, #F5B97F, #7C3F16, #E8A468)',
  },
  frame_alas: {
    cssClass: 'fc-frame-alas',
    previewGradient: 'linear-gradient(135deg, #F8FAFC, #94A3B8, #E2E8F0)',
  },
  frame_corona: {
    cssClass: 'fc-frame-corona',
    previewGradient: 'linear-gradient(135deg, #FDE047, #CA8A04, #854D0E)',
  },
  frame_halo_neon: {
    cssClass: 'fc-frame-halo-neon',
    previewGradient: 'linear-gradient(135deg, #22D3EE, #6D28D9, #22D3EE)',
  },
  frame_holografico: {
    cssClass: 'fc-frame-holografico',
    previewGradient: 'conic-gradient(from 0deg, #F0ABFC, #22D3EE, #10B981, #FACC15, #F0ABFC)',
  },
};

export const BANNER_VISUALS: Record<string, BannerVisual> = {
  // ── Rangos I ──
  banner_primer_paso: {
    cssClass: 'fc-ban-primer-paso',
    background: 'linear-gradient(135deg, #3F3F46 0%, #27272A 55%, #09090B 100%)',
    glow: 'rgba(161, 161, 170, 0.25)',
  },
  banner_trinchera: {
    cssClass: 'fc-ban-trinchera',
    background: 'linear-gradient(135deg, #4D5B2A 0%, #3F4A24 55%, #181E0D 100%)',
    glow: 'rgba(163, 184, 108, 0.28)',
  },
  banner_blindado: {
    cssClass: 'fc-ban-blindado',
    background: 'linear-gradient(135deg, #64748B 0%, #334155 55%, #0F172A 100%)',
    glow: 'rgba(203, 213, 225, 0.3)',
  },
  banner_forja: {
    cssClass: 'fc-ban-forja',
    background: 'radial-gradient(circle at 24% 30%, #EA580C 0%, #7F1D1D 52%, #18181B 100%)',
    glow: 'rgba(234, 88, 12, 0.42)',
  },
  banner_guardian: {
    cssClass: 'fc-ban-guardian',
    background: 'linear-gradient(135deg, #94A3B8 0%, #334155 52%, #0F172A 100%)',
    glow: 'rgba(241, 245, 249, 0.3)',
  },
  banner_dragon: {
    cssClass: 'fc-ban-dragon',
    background: 'linear-gradient(135deg, #CA8A04 0%, #7F1D1D 55%, #18181B 100%)',
    glow: 'rgba(250, 204, 21, 0.35)',
  },
  banner_aurora: {
    cssClass: 'fc-ban-aurora',
    background: 'linear-gradient(135deg, #064E3B 0%, #0E7490 50%, #6D28D9 100%)',
    glow: 'rgba(34, 211, 238, 0.38)',
  },

  // ── Hitos ──
  banner_carbono: {
    cssClass: 'fc-ban-carbono',
    background: 'repeating-linear-gradient(45deg, #27272A 0px, #27272A 8px, #18181B 8px, #18181B 16px)',
    glow: 'rgba(148, 163, 184, 0.25)',
  },
  banner_neon: {
    cssClass: 'fc-ban-neon',
    background: 'linear-gradient(135deg, #0B1026 0%, #0F172A 100%)',
    glow: 'rgba(34, 211, 238, 0.42)',
  },
  banner_holograma: {
    cssClass: 'fc-ban-holograma',
    background: 'linear-gradient(125deg, #831843 0%, #1E3A8A 35%, #065F46 70%, #713F12 100%)',
    glow: 'rgba(240, 171, 252, 0.42)',
  },

  // ── Colección Militar (#A3B86C) ──
  banner_camuflaje: {
    cssClass: 'fc-ban-camuflaje',
    background: '#3F4A24',
    glow: 'rgba(163, 184, 108, 0.3)',
  },
  banner_blindaje: {
    cssClass: 'fc-ban-blindaje',
    background: 'linear-gradient(135deg, #475569 0%, #27272A 60%, #18181B 100%)',
    glow: 'rgba(148, 163, 184, 0.3)',
  },
  banner_alerta: {
    cssClass: 'fc-ban-alerta',
    background: 'repeating-linear-gradient(-45deg, #CA8A04 0px, #CA8A04 12px, #18181B 12px, #18181B 24px)',
    glow: 'rgba(202, 138, 4, 0.35)',
  },

  // ── Colección Neón (#22D3EE) ──
  banner_reticula_cian: {
    cssClass: 'fc-ban-reticula-cian',
    background: 'linear-gradient(135deg, #0B1324 0%, #09090B 100%)',
    glow: 'rgba(34, 211, 238, 0.38)',
  },
  banner_ocaso: {
    cssClass: 'fc-ban-ocaso',
    background: 'linear-gradient(135deg, #1E1B4B 0%, #BE185D 55%, #F59E0B 100%)',
    glow: 'rgba(245, 158, 11, 0.35)',
  },
  banner_pulso: {
    cssClass: 'fc-ban-pulso',
    background: 'radial-gradient(circle at 75% 50%, rgba(124, 58, 237, 0.65) 0%, #1E1B4B 50%, #09090B 100%)',
    glow: 'rgba(124, 58, 237, 0.42)',
  },

  // ── Colección Fantasía (#F0ABFC) ──
  banner_escamas_dragon: {
    cssClass: 'fc-ban-escamas-dragon',
    background: 'linear-gradient(135deg, #991B1B 0%, #450A0A 65%, #18181B 100%)',
    glow: 'rgba(220, 38, 38, 0.4)',
  },
  banner_arcano: {
    cssClass: 'fc-ban-arcano',
    background: 'conic-gradient(from 135deg at 35% 50%, #312E81, #86198F, #0F766E, #312E81)',
    glow: 'rgba(240, 171, 252, 0.38)',
  },
  banner_fenix: {
    cssClass: 'fc-ban-fenix',
    background: 'radial-gradient(circle at 25% 28%, #FDE047 0%, #EA580C 42%, #450A0A 100%)',
    glow: 'rgba(253, 224, 71, 0.42)',
  },
};

export const COSMETIC_RARITY_LABELS: Record<CosmeticRarity, string> = {
  common: 'Común',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Legendario',
};

export function resolveColorVisual(colorId: string | null | undefined): ColorVisual {
  if (colorId && RANK_COLOR_VISUALS[colorId]) {
    return RANK_COLOR_VISUALS[colorId];
  }
  const legacy = colorId ? BANNER_COLORS.find((c) => c.id === colorId) : undefined;
  if (legacy) {
    return {
      gradient: legacy.gradient,
      accent: '#CBD5E1',
      glow: 'rgba(16, 185, 129, 0.22)',
    };
  }
  return RANK_COLOR_VISUALS['color_gris_acero'];
}

export function resolveTextureClass(textureId: string | null | undefined): string {
  if (!textureId || textureId === 'none' || textureId === 'p0') return '';
  if (TEXTURE_CLASSES[textureId]) return TEXTURE_CLASSES[textureId];
  const legacy = BANNER_PATTERNS.find((p) => p.id === textureId);
  return legacy?.cssClass ?? '';
}

export function resolveFrameVisual(frameId: string | null | undefined): { cssClass: string; previewGradient: string } {
  if (!frameId || frameId === 'none') return FRAME_VISUALS['none'];
  if (FRAME_VISUALS[frameId]) return FRAME_VISUALS[frameId];
  if (frameId === 'rank') {
    return {
      cssClass: 'fc-frame-rank-legacy',
      previewGradient: 'linear-gradient(135deg, #CBD5E1, #10B981, #F59E0B)',
    };
  }
  const legacy = FRAME_CATALOG.find((f) => f.id === frameId);
  if (legacy) {
    return { cssClass: legacy.cssClass, previewGradient: legacy.previewGradient };
  }
  return {
    cssClass: `frame-${frameId}`,
    previewGradient: 'linear-gradient(135deg, #F59E0B, #7C3AED)',
  };
}

export function resolveBannerVisual(bannerId: string | null | undefined): BannerVisual | null {
  if (!bannerId || bannerId === 'none') return null;
  return BANNER_VISUALS[bannerId] ?? null;
}

const LEGACY_FRAME_NAMES: Record<string, string> = {
  rank: 'Marco de rango',
  rank_0: 'Marco Recluta clásico',
  rank_1: 'Marco Bronce clásico',
  rank_2: 'Marco Plata clásico',
  rank_3: 'Marco Esmeralda clásico',
  rank_4: 'Marco Dorado clásico',
  rank_5: 'Marco Zeus clásico',
  fav_coach: 'Favorito del Coach',
  mvp_month: 'MVP del Mes',
  fire_soul: 'Alma de Fuego',
  streak_30: 'Llama Eterna',
  pr_10: 'Récord Olímpico',
  coach_star: 'Estrella del Coach',
};

const SLOT_FALLBACK_PREFIX: Record<'color' | 'texture' | 'frame' | 'banner', string> = {
  color: 'Color clásico',
  texture: 'Textura clásica',
  frame: 'Marco clásico',
  banner: 'Banner clásico',
};

/**
 * Garantiza un nombre legible en español para cualquier cosmético legado
 * sin alterar nunca su ID interno en BD.
 */
export function formatLegacyCosmeticName(
  id: string,
  slot: 'color' | 'texture' | 'frame' | 'banner'
): string {
  const known = getLegacyCosmeticMeta(id);
  if (known) return known.name;
  return SLOT_FALLBACK_PREFIX[slot];
}

export function getLegacyCosmeticMeta(
  id: string
): { name: string; editorSlot: 'color' | 'texture' | 'frame' } | null {
  const color = BANNER_COLORS.find((c) => c.id === id);
  if (color) return { name: color.label, editorSlot: 'color' };

  const pattern = BANNER_PATTERNS.find((p) => p.id === id);
  if (pattern && pattern.id !== 'p0') return { name: pattern.label, editorSlot: 'texture' };

  const frame = FRAME_CATALOG.find((f) => f.id === id);
  if (frame && frame.id !== 'none') return { name: frame.name, editorSlot: 'frame' };

  if (LEGACY_FRAME_NAMES[id]) {
    return { name: LEGACY_FRAME_NAMES[id], editorSlot: 'frame' };
  }

  return null;
}

