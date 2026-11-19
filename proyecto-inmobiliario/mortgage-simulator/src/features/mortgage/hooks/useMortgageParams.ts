import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

export interface MortgageUrlParams {
  price: number;
  downPayment: number;
  years: number;
  interestRate: number;
  propertyId: string | null;
  
  // Asunciones de inversión
  monthlyRent: number;
  operatingExpensesPercent: number;
  vacancyRatePercent: number;
  annualAppreciationRate: number;
  discountRate: number;
  holdingPeriodYears: number;
}

const DEFAULTS: MortgageUrlParams = {
  price: 300000,
  downPayment: 60000,
  years: 25,
  interestRate: 2.8,
  propertyId: null,
  
  monthlyRent: 1500,
  operatingExpensesPercent: 15,
  vacancyRatePercent: 5,
  annualAppreciationRate: 3,
  discountRate: 5,
  holdingPeriodYears: 10,
};

const CONSTRAINTS = {
  minPrice: 10000,
  maxPrice: 10000000,
  minYears: 5,
  maxYears: 40,
  minInterestRate: 0.1,
  maxInterestRate: 15.0,
  minRent: 0,
  maxRent: 50000,
  minPercent: 0,
  maxPercent: 100,
  minHoldingYears: 1,
  maxHoldingYears: 50,
};

function parseNumber(value: string | null, fallback: number, min?: number, max?: number): number {
  if (!value) return fallback;
  const parsed = parseFloat(value);
  if (isNaN(parsed)) return fallback;
  if (min !== undefined && parsed < min) return min;
  if (max !== undefined && parsed > max) return max;
  return Math.round(parsed * 100) / 100;
}

export function useMortgageParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: MortgageUrlParams = useMemo(() => {
    const rawPrice = parseNumber(
      searchParams.get('price'),
      DEFAULTS.price,
      CONSTRAINTS.minPrice,
      CONSTRAINTS.maxPrice
    );
    const rawDownPayment = parseNumber(
      searchParams.get('downPayment'),
      Math.round(rawPrice * 0.2), // 20% por defecto si no viene
      0,
      rawPrice
    );
    const rawYears = Math.round(
      parseNumber(searchParams.get('years'), DEFAULTS.years, CONSTRAINTS.minYears, CONSTRAINTS.maxYears)
    );
    const rawInterestRate = parseNumber(
      searchParams.get('interestRate'),
      DEFAULTS.interestRate,
      CONSTRAINTS.minInterestRate,
      CONSTRAINTS.maxInterestRate
    );
    
    // Investment Assumptions
    const monthlyRent = parseNumber(searchParams.get('monthlyRent'), DEFAULTS.monthlyRent, CONSTRAINTS.minRent, CONSTRAINTS.maxRent);
    const operatingExpensesPercent = parseNumber(searchParams.get('operatingExpensesPercent'), DEFAULTS.operatingExpensesPercent, CONSTRAINTS.minPercent, CONSTRAINTS.maxPercent);
    const vacancyRatePercent = parseNumber(searchParams.get('vacancyRatePercent'), DEFAULTS.vacancyRatePercent, CONSTRAINTS.minPercent, CONSTRAINTS.maxPercent);
    const annualAppreciationRate = parseNumber(searchParams.get('annualAppreciationRate'), DEFAULTS.annualAppreciationRate, CONSTRAINTS.minPercent, CONSTRAINTS.maxPercent);
    const discountRate = parseNumber(searchParams.get('discountRate'), DEFAULTS.discountRate, CONSTRAINTS.minPercent, CONSTRAINTS.maxPercent);
    const holdingPeriodYears = Math.round(parseNumber(searchParams.get('holdingPeriodYears'), DEFAULTS.holdingPeriodYears, CONSTRAINTS.minHoldingYears, CONSTRAINTS.maxHoldingYears));

    const propertyId = searchParams.get('propertyId');

    return {
      price: rawPrice,
      downPayment: Math.min(rawDownPayment, rawPrice),
      years: rawYears,
      interestRate: rawInterestRate,
      propertyId: propertyId ? propertyId.trim() : null,
      monthlyRent,
      operatingExpensesPercent,
      vacancyRatePercent,
      annualAppreciationRate,
      discountRate,
      holdingPeriodYears
    };
  }, [searchParams]);

  const setParams = useCallback(
    (newParams: Partial<MortgageUrlParams>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          if (newParams.price !== undefined) next.set('price', newParams.price.toString());
          if (newParams.downPayment !== undefined) next.set('downPayment', newParams.downPayment.toString());
          if (newParams.years !== undefined) next.set('years', newParams.years.toString());
          if (newParams.interestRate !== undefined) next.set('interestRate', newParams.interestRate.toString());
          
          if (newParams.monthlyRent !== undefined) next.set('monthlyRent', newParams.monthlyRent.toString());
          if (newParams.operatingExpensesPercent !== undefined) next.set('operatingExpensesPercent', newParams.operatingExpensesPercent.toString());
          if (newParams.vacancyRatePercent !== undefined) next.set('vacancyRatePercent', newParams.vacancyRatePercent.toString());
          if (newParams.annualAppreciationRate !== undefined) next.set('annualAppreciationRate', newParams.annualAppreciationRate.toString());
          if (newParams.discountRate !== undefined) next.set('discountRate', newParams.discountRate.toString());
          if (newParams.holdingPeriodYears !== undefined) next.set('holdingPeriodYears', newParams.holdingPeriodYears.toString());

          if (newParams.propertyId !== undefined) {
            if (newParams.propertyId) {
              next.set('propertyId', newParams.propertyId);
            } else {
              next.delete('propertyId');
            }
          }

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  return {
    params,
    setParams,
    constraints: CONSTRAINTS,
  };
}
