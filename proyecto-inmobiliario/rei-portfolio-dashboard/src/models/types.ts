export type AssetType = 'Residential' | 'Commercial' | 'Industrial';
export type ScenarioType = 'Optimistic' | 'Base' | 'Pessimistic';

export interface Property {
  id: string;
  name: string;
  city: string;
  assetType: AssetType;
  purchasePrice: number;
  currentValue: number;
  monthlyRent: number;
  operatingExpenses: number;
  vacancyRate: number; // percentage (0-100)
  mortgagePayment: number;
  downPayment: number;
  renovationCost?: number;
}

export interface MacroScenario {
  type: ScenarioType;
  inflationRate: number; // percentage
  vacancyModifier: number; // percentage points to add/subtract
  rentIncrease: number; // percentage annual increase
  expenseIncrease: number; // percentage annual increase
  mortgageInterestRate: number; // percentage annual interest rate
}

export interface PortfolioKPIs {
  averageCapRate: number;
  cashOnCashReturn: number;
  netMonthlyCashflow: number;
  projectedROI: number; // 10-year based
}

export interface CashFlowProjection {
  year: number;
  cashFlow: number;
  accumulatedEquity: number;
  investedCapital: number;
  appreciation: number;
}

export interface ProjectionResult {
  projections10Year: CashFlowProjection[];
  projections20Year: CashFlowProjection[];
  projections30Year: CashFlowProjection[];
  kpis: PortfolioKPIs;
}
