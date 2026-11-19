import { 
  ClosingCostsConfig, 
  resolveClosingCosts, 
  calculateClosingCosts 
} from './acquisitionCosts';

export interface ExtraPaymentConfig {
  month: number;
  amount: number;
  type: 'reduce_term' | 'reduce_payment';
}

export interface MortgageInput {
  propertyPrice: number;
  downPayment: number;          // importe absoluto (NO %)
  years: number;
  annualInterestRate: number;   // ej: 3.5 para 3.5%
  region?: string;              // key de CLOSING_COSTS_BY_REGION
  closingCosts?: Partial<ClosingCostsConfig>; // overrides finos
  extraPayments?: ExtraPaymentConfig[];
}

export interface AmortizationMonth {
  month: number;
  payment: number;
  principalPayment: number;
  interestPayment: number;
  extraPayment: number;
  remainingBalance: number;
  accumulatedInterest: number;
  accumulatedPrincipal: number;
  accumulatedExtra: number;
}

export interface AmortizationYear {
  year: number;
  totalPayment: number;
  totalPrincipalPayment: number;
  totalInterestPayment: number;
  totalExtraPayment: number;
  remainingBalance: number;
  accumulatedInterest: number;
  accumulatedPrincipal: number;
  accumulatedExtra: number;
  months: AmortizationMonth[];
}

export interface MortgageResult {
  monthlyPayment: number;
  loanAmount: number;
  totalInterest: number;
  totalPaid: number;
  inflectionMonth: number | null;
  closingCosts: {
    itp: number;
    notary: number;
    registry: number;
    appraisal: number;
    total: number;
  };
  totalCostReal: number;
  monthsSaved: number;
  amortizationSchedule: AmortizationMonth[];
  yearlySchedule: AmortizationYear[];
}

/**
 * Rounds a number to 2 decimal places to avoid floating point issues.
 */
export const round2 = (num: number): number => Math.round(num * 100) / 100;

/**
 * Calculates a mortgage using the French amortization system.
 */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  const loanAmount = input.propertyPrice - input.downPayment;
  const costsConfig = resolveClosingCosts(input.region, input.closingCosts);
  const closingCosts = calculateClosingCosts(input.propertyPrice, costsConfig);

  if (loanAmount <= 0) {
    return {
      monthlyPayment: 0,
      loanAmount: 0,
      totalInterest: 0,
      totalPaid: 0,
      inflectionMonth: null,
      closingCosts,
      totalCostReal: round2(input.propertyPrice + closingCosts.total),
      monthsSaved: 0,
      amortizationSchedule: [],
      yearlySchedule: [],
    };
  }

  const monthlyInterestRate = input.annualInterestRate / 100 / 12;
  const totalMonths = input.years * 12;

  // Calculate fixed monthly payment
  let monthlyPayment = 0;
  if (monthlyInterestRate > 0) {
    monthlyPayment =
      loanAmount *
      (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, totalMonths)) /
      (Math.pow(1 + monthlyInterestRate, totalMonths) - 1);
  } else {
    monthlyPayment = loanAmount / totalMonths;
  }

  monthlyPayment = round2(monthlyPayment);

  let currentBalance = loanAmount;
  let accumulatedInterest = 0;
  let accumulatedPrincipal = 0;
  let accumulatedExtra = 0;
  let inflectionMonth: number | null = null;
  let currentMonthlyPayment = monthlyPayment;

  const amortizationSchedule: AmortizationMonth[] = [];
  const extraPayments = input.extraPayments || [];

  let month = 1;
  let remainingMonths = totalMonths;

  while (currentBalance > 0.01 && month <= totalMonths) {
    const interestPayment = round2(currentBalance * monthlyInterestRate);
    let principalPayment = round2(currentMonthlyPayment - interestPayment);
    let extraPaymentAmount = 0;
    let reducesPayment = false;

    // Check for extra payments
    const extrasThisMonth = extraPayments.filter(ep => ep.month === month);
    for (const ep of extrasThisMonth) {
      extraPaymentAmount += ep.amount;
      if (ep.type === 'reduce_payment') reducesPayment = true;
    }

    // Adjust if principal + extra exceeds balance
    if (principalPayment + extraPaymentAmount >= currentBalance) {
      principalPayment = round2(currentBalance - extraPaymentAmount);
      if (principalPayment < 0) {
        extraPaymentAmount = currentBalance;
        principalPayment = 0;
      }
      currentMonthlyPayment = round2(principalPayment + interestPayment);
    }

    currentBalance = round2(currentBalance - (principalPayment + extraPaymentAmount));
    accumulatedInterest = round2(accumulatedInterest + interestPayment);
    accumulatedPrincipal = round2(accumulatedPrincipal + principalPayment);
    accumulatedExtra = round2(accumulatedExtra + extraPaymentAmount);

    if (inflectionMonth === null && principalPayment > interestPayment) {
      inflectionMonth = month;
    }

    amortizationSchedule.push({
      month,
      payment: currentMonthlyPayment,
      principalPayment,
      interestPayment,
      extraPayment: extraPaymentAmount,
      remainingBalance: Math.max(0, currentBalance),
      accumulatedInterest,
      accumulatedPrincipal,
      accumulatedExtra,
    });
    
    remainingMonths--;

    // Recalculate payment if reducing payment strategy is used
    if (currentBalance > 0.01 && reducesPayment) {
      if (monthlyInterestRate > 0) {
        currentMonthlyPayment = currentBalance *
          (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, remainingMonths)) /
          (Math.pow(1 + monthlyInterestRate, remainingMonths) - 1);
      } else {
        currentMonthlyPayment = currentBalance / remainingMonths;
      }
      currentMonthlyPayment = round2(currentMonthlyPayment);
    }

    month++;
  }

  // Group by year
  const yearlySchedule: AmortizationYear[] = [];
  for (let y = 0; y < input.years; y++) {
    const yearMonths = amortizationSchedule.slice(y * 12, (y + 1) * 12);
    if (yearMonths.length === 0) break;
    const lastMonthInYear = yearMonths[yearMonths.length - 1];

    yearlySchedule.push({
      year: y + 1,
      totalPayment: round2(yearMonths.reduce((sum, m) => sum + m.payment, 0)),
      totalPrincipalPayment: round2(yearMonths.reduce((sum, m) => sum + m.principalPayment, 0)),
      totalInterestPayment: round2(yearMonths.reduce((sum, m) => sum + m.interestPayment, 0)),
      totalExtraPayment: round2(yearMonths.reduce((sum, m) => sum + m.extraPayment, 0)),
      remainingBalance: lastMonthInYear.remainingBalance,
      accumulatedInterest: lastMonthInYear.accumulatedInterest,
      accumulatedPrincipal: lastMonthInYear.accumulatedPrincipal,
      accumulatedExtra: lastMonthInYear.accumulatedExtra,
      months: yearMonths,
    });
  }

  const totalPaidToBank = round2(accumulatedPrincipal + accumulatedExtra + accumulatedInterest);
  const monthsSaved = totalMonths - amortizationSchedule.length;

  return {
    monthlyPayment,
    loanAmount,
    totalInterest: accumulatedInterest,
    totalPaid: totalPaidToBank,
    inflectionMonth,
    closingCosts,
    totalCostReal: round2(totalPaidToBank + closingCosts.total + input.downPayment),
    monthsSaved,
    amortizationSchedule,
    yearlySchedule,
  };
}
