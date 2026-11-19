import { MortgageResult, round2 } from './frenchAmortization';

export interface InvestmentAssumptions {
  monthlyRent: number;
  operatingExpensesPercent: number; // e.g., 15 for 15%
  vacancyRatePercent: number;       // e.g., 5 for 5%
  annualAppreciationRate: number;   // e.g., 3 for 3%
  discountRate: number;             // e.g., 5 for 5%
  holdingPeriodYears: number;       // e.g., 10
}

export interface InvestmentResult {
  monthlyGrossRent: number;
  monthlyOperatingExpenses: number;
  monthlyVacancyLoss: number;
  monthlyNetOperatingIncome: number; // NOI
  monthlyCashFlow: number;           // NOI - Mortgage Payment
  annualCashFlow: number;
  totalInitialInvestment: number;
  cashOnCashROI: number;             // %
  irr: number;                       // %
  npv: number;
  projectedSalePrice: number;
}

/**
 * Aproximación de la Tasa Interna de Retorno (TIR / IRR) mediante el método de Newton-Raphson.
 * @param cashFlows Flujos de caja anuales (el inicial debe ser negativo)
 * @param guess Suposición inicial (ej. 0.1 para 10%)
 */
export function calculateIRR(cashFlows: number[], guess: number = 0.1): number {
  const maxIterations = 1000;
  let rate = guess;
  for (let i = 0; i < maxIterations; i++) {
    let npv = 0;
    let npvDerivative = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      npv += cashFlows[t] / Math.pow(1 + rate, t);
      if (t > 0) {
        npvDerivative -= (t * cashFlows[t]) / Math.pow(1 + rate, t + 1);
      }
    }
    if (npvDerivative === 0) break;
    const newRate = rate - npv / npvDerivative;
    if (Math.abs(newRate - rate) < 1e-6) return round2(newRate * 100);
    rate = newRate;
  }
  return round2(rate * 100); // Retornar como porcentaje aunque no converja totalmente
}

/**
 * Cálculo del Valor Actual Neto (VAN / NPV).
 */
export function calculateNPV(discountRatePercent: number, cashFlows: number[]): number {
  const r = discountRatePercent / 100;
  const npv = cashFlows.reduce((acc, val, i) => acc + val / Math.pow(1 + r, i), 0);
  return round2(npv);
}

/**
 * Calcula las proyecciones de rentabilidad neta combinando la hipoteca y las asunciones del inversor.
 */
export function calculateInvestmentMetrics(
  mortgageResult: MortgageResult,
  propertyPrice: number,
  downPayment: number,
  assumptions: InvestmentAssumptions
): InvestmentResult {
  const {
    monthlyRent,
    operatingExpensesPercent,
    vacancyRatePercent,
    annualAppreciationRate,
    discountRate,
    holdingPeriodYears
  } = assumptions;

  // Operativa mensual
  const monthlyOperatingExpenses = round2(monthlyRent * (operatingExpensesPercent / 100));
  const monthlyVacancyLoss = round2(monthlyRent * (vacancyRatePercent / 100));
  const monthlyNetOperatingIncome = round2(monthlyRent - monthlyOperatingExpenses - monthlyVacancyLoss);
  const monthlyCashFlow = round2(monthlyNetOperatingIncome - mortgageResult.monthlyPayment);
  const annualCashFlow = round2(monthlyCashFlow * 12);

  // Capital inicial
  const totalInitialInvestment = round2(downPayment + mortgageResult.closingCosts.total);

  // Cash-on-Cash
  const cashOnCashROI = totalInitialInvestment > 0 
    ? round2((annualCashFlow / totalInitialInvestment) * 100) 
    : 0;

  // Proyección de venta
  const projectedSalePrice = round2(propertyPrice * Math.pow(1 + (annualAppreciationRate / 100), holdingPeriodYears));
  
  // Saldo pendiente de la hipoteca en el año de venta (holdingPeriodYears)
  const remainingMortgage = mortgageResult.yearlySchedule[holdingPeriodYears - 1]?.remainingBalance ?? 0;
  
  // Retorno líquido al vender (Net proceeds) asumiendo 5% de gastos de venta
  const saleExpenses = round2(projectedSalePrice * 0.05);
  const netProceedsFromSale = round2(projectedSalePrice - saleExpenses - remainingMortgage);

  // Construir array de Cash Flows para TIR y VAN
  // CF0 = -Inversión Inicial
  // CF1..N-1 = Cash Flow Anual
  // CFN = Cash Flow Anual + Beneficio Neto de Venta
  const cashFlows: number[] = [-totalInitialInvestment];
  for (let y = 1; y <= holdingPeriodYears; y++) {
    if (y === holdingPeriodYears) {
      cashFlows.push(annualCashFlow + netProceedsFromSale);
    } else {
      cashFlows.push(annualCashFlow);
    }
  }

  const irr = calculateIRR(cashFlows);
  const npv = calculateNPV(discountRate, cashFlows);

  return {
    monthlyGrossRent: round2(monthlyRent),
    monthlyOperatingExpenses,
    monthlyVacancyLoss,
    monthlyNetOperatingIncome,
    monthlyCashFlow,
    annualCashFlow,
    totalInitialInvestment,
    cashOnCashROI,
    irr,
    npv,
    projectedSalePrice,
  };
}
