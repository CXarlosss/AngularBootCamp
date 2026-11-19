// ═══════════════════════════════════════════════════════════
// Configuración de costes de compra por comunidad autónoma
// Tasas ITP: vivienda USADA, tipo general (2026).
// OJO: Cataluña, CLM, Cantabria, Galicia y Canarias tienen
// tramos progresivos — aquí usamos el tipo general medio.
// TODO v2: tablas escalonadas por tramo de precio.
// ═══════════════════════════════════════════════════════════

export interface ClosingCostsConfig {
  itpRate: number;        // % sobre precio de compra
  notaryRate: number;     // % sobre precio (≈0.5%)
  registryRate: number;   // % sobre precio (≈0.3%)
  appraisalFee: number;   // € fijos
}

export const CLOSING_COSTS_BY_REGION: Record<string, ClosingCostsConfig> = {
  madrid:              { itpRate: 0.06, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  andalucia:           { itpRate: 0.07, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  aragon:              { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  asturias:            { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  baleares:            { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  canarias:            { itpRate: 0.065, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  cantabria:           { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  castilla_la_mancha:  { itpRate: 0.09, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  castilla_y_leon:     { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  cataluna:            { itpRate: 0.10, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  extremadura:         { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  galicia:             { itpRate: 0.09, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  la_rioja:            { itpRate: 0.07, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  murcia:              { itpRate: 0.08, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  navarra:             { itpRate: 0.04, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  pais_vasco:          { itpRate: 0.04, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
  valencia:            { itpRate: 0.10, notaryRate: 0.005, registryRate: 0.003, appraisalFee: 400 },
};

// Comportamiento actual (Madrid) = default → cero breaking changes
export const DEFAULT_CLOSING_COSTS: ClosingCostsConfig = CLOSING_COSTS_BY_REGION['madrid'];

export function resolveClosingCosts(region?: string, overrides?: Partial<ClosingCostsConfig>): ClosingCostsConfig {
  const base = (region && CLOSING_COSTS_BY_REGION[region])
    ? CLOSING_COSTS_BY_REGION[region]
    : DEFAULT_CLOSING_COSTS;

  return { ...base, ...(overrides ?? {}) };
}

export function calculateClosingCosts(
  propertyPrice: number,
  config: ClosingCostsConfig
): { itp: number; notary: number; registry: number; appraisal: number; total: number } {
  const round2 = (num: number) => Math.round(num * 100) / 100;
  const itp = round2(propertyPrice * config.itpRate);
  const notary = round2(propertyPrice * config.notaryRate);
  const registry = round2(propertyPrice * config.registryRate);
  const appraisal = round2(config.appraisalFee);
  return { itp, notary, registry, appraisal, total: round2(itp + notary + registry + appraisal) };
}
