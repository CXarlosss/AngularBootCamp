import * as Comlink from 'comlink';
import type { MacroScenario, ProjectionResult, CashFlowProjection, PortfolioKPIs } from '../models/types';
import { calculateMortgage } from '../../../shared/src/lib/mortgage-engine';
import type { PortfolioProperty } from '../../../shared/src/lib/apiClient';

const calculateProjections = (properties: PortfolioProperty[], scenario: MacroScenario): ProjectionResult => {
  // Simple Mock Implementation of heavy calculations
  // In a real scenario, this would do detailed year-over-year amortization, tax calculations, etc.

  let totalPurchasePrice = 0;
  let totalCurrentValue = 0;
  let totalNOI = 0; // Net Operating Income
  let totalCashInvested = 0;
  let totalMonthlyCashflow = 0;

  properties.forEach(pp => {
    totalPurchasePrice += pp.actualPurchasePrice;
    totalCurrentValue += pp.actualPurchasePrice * 1.05; // Dummy appreciation
    totalCashInvested += pp.downPayment + pp.closingCosts + pp.renovationCost;

    // Adjust for scenario
    const monthlyRent = pp.property.estimatedMonthlyRent || 0;
    const operatingExpenses = pp.property.operatingExpenses || 0;
    
    const adjustedRent = monthlyRent * (1 + scenario.rentIncrease / 100);
    const adjustedExpenses = operatingExpenses / 12 * (1 + scenario.expenseIncrease / 100);
    const adjustedVacancy = Math.max(0, 5 + scenario.vacancyModifier); // Base 5%

    const annualIncome = adjustedRent * 12 * (1 - adjustedVacancy / 100);
    const annualExpenses = adjustedExpenses * 12;
    const noi = annualIncome - annualExpenses;
    totalNOI += noi;

    // Dynamically calculate mortgage using the shared engine based on scenario rates
    const mortgageRes = calculateMortgage({
      propertyPrice: pp.actualPurchasePrice,
      downPayment: pp.downPayment,
      years: 30, // Standard 30 year
      annualInterestRate: scenario.mortgageInterestRate
    });
    
    const annualMortgage = mortgageRes.monthlyPayment * 12;
    totalMonthlyCashflow += (noi - annualMortgage) / 12;
  });

  const averageCapRate = totalCurrentValue > 0 ? (totalNOI / totalCurrentValue) * 100 : 0;
  const cashOnCashReturn = totalCashInvested > 0 ? ((totalMonthlyCashflow * 12) / totalCashInvested) * 100 : 0;

  // 10 and 20 year projections
  const generateProjections = (years: number): CashFlowProjection[] => {
    const projections: CashFlowProjection[] = [];
    let currentEquity = totalCurrentValue - (totalPurchasePrice - totalCashInvested); // simplified initial equity
    let currentAnnualCashflow = totalMonthlyCashflow * 12;

    for (let i = 1; i <= years; i++) {
      // Equity growth based on inflation (simplified appreciation)
      const previousValue = i === 1 ? totalCurrentValue : totalCurrentValue * Math.pow(1 + scenario.inflationRate / 100, i - 1);
      const currentValue = previousValue * (1 + scenario.inflationRate / 100);
      
      // Assume a simplistic principal paydown (e.g., 2% of property value per year)
      // This is a simplification.
      const principalPaydown = totalPurchasePrice * 0.02 * i; 
      
      currentEquity = currentValue - (totalPurchasePrice - totalCashInvested - principalPaydown);
      const appreciation = currentValue - totalPurchasePrice;
      
      // Cashflow growth
      currentAnnualCashflow *= (1 + (scenario.rentIncrease - scenario.expenseIncrease) / 100);

      projections.push({
        year: new Date().getFullYear() + i,
        cashFlow: currentAnnualCashflow,
        accumulatedEquity: currentEquity,
        investedCapital: totalCashInvested + principalPaydown, // Include paydown as invested/equity
        appreciation: Math.max(0, appreciation)
      });
    }
    return projections;
  };

  const projections10Year = generateProjections(10);
  const projections20Year = generateProjections(20);
  const projections30Year = generateProjections(30);

  // Projected ROI (10 year)
  const final10YearEquity = projections10Year[9]?.accumulatedEquity || 0;
  let total10YearCashflow = 0;
  projections10Year.forEach(p => total10YearCashflow += p.cashFlow);

  const projectedROI = totalCashInvested > 0 
    ? ((final10YearEquity + total10YearCashflow - totalCashInvested) / totalCashInvested) * 100 
    : 0;

  const kpis: PortfolioKPIs = {
    averageCapRate,
    cashOnCashReturn,
    netMonthlyCashflow: totalMonthlyCashflow,
    projectedROI
  };

  return {
    projections10Year,
    projections20Year,
    projections30Year,
    kpis
  };
};

export const workerAPI = {
  calculateProjections
};

export type FinancialWorker = typeof workerAPI;

Comlink.expose(workerAPI);
