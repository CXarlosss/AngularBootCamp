import { useMemo, useCallback } from 'react';
import { useMortgageParams } from './useMortgageParams';
import { properties as mockProperties } from '../../../../../shared/src/data/properties';
import type { Property } from '../../../../../shared/src/types/property';
import { calculateMortgage, calculateInvestmentMetrics } from '../../../../../shared/src/lib/mortgage-engine';
import { useCanvasStore } from '../../../../../canvas-comparator/src/features/comparator/store/useCanvasStore';

export function useMortgageCalculator() {
  const { params, setParams, constraints } = useMortgageParams();
  const canvasCards = useCanvasStore((state) => state.cards);

  // 1. Detección y enlace con la propiedad (Mock o del Canvas)
  const selectedProperty: Property | null = useMemo(() => {
    if (!params.propertyId) return null;
    
    // Primero buscar en las propiedades activas del Canvas
    const canvasProp = canvasCards.find((c) => c.property.id === params.propertyId)?.property;
    if (canvasProp) return canvasProp;

    // Fallback al mock
    return mockProperties.find((p) => p.id === params.propertyId) ?? null;
  }, [params.propertyId, canvasCards]);

  // Acción para cargar una propiedad directamente del dataset
  const selectProperty = useCallback(
    (propertyId: string) => {
      // Buscar tanto en mock como en canvas
      let prop = mockProperties.find((p) => p.id === propertyId);
      if (!prop) {
        prop = canvasCards.find((c) => c.property.id === propertyId)?.property;
      }
      
      if (!prop) return;

      const downPayment20Percent = Math.round(prop.price * 0.2);
      setParams({
        propertyId: prop.id,
        price: prop.price,
        downPayment: downPayment20Percent,
        // Al seleccionar propiedad, autocompletamos el alquiler si está disponible
        monthlyRent: prop.financials.estimatedMonthlyRent || 0
      });
    },
    [setParams, canvasCards]
  );

  const clearPropertySelection = useCallback(() => {
    setParams({ propertyId: null });
  }, [setParams]);

  const downPaymentPercent = useMemo(() => {
    if (params.price === 0) return 0;
    return Math.round((params.downPayment / params.price) * 100);
  }, [params.price, params.downPayment]);

  // 2. Cálculos Financieros Memoizados mediante el Motor
  const mortgageResult = useMemo(() => {
    return calculateMortgage({
      propertyPrice: params.price,
      downPayment: params.downPayment,
      years: params.years,
      annualInterestRate: params.interestRate
    });
  }, [params.price, params.downPayment, params.years, params.interestRate]);

  // 3. Métricas de Inversión (TIR, VAN, Cash Flow)
  const investmentResult = useMemo(() => {
    return calculateInvestmentMetrics(
      mortgageResult, 
      params.price, 
      params.downPayment, 
      {
        monthlyRent: params.monthlyRent,
        operatingExpensesPercent: params.operatingExpensesPercent,
        vacancyRatePercent: params.vacancyRatePercent,
        annualAppreciationRate: params.annualAppreciationRate,
        discountRate: params.discountRate,
        holdingPeriodYears: params.holdingPeriodYears
      }
    );
  }, [mortgageResult, params]);

  const loanPrincipal = mortgageResult.loanAmount;
  const monthlyPayment = mortgageResult.monthlyPayment;
  const schedule = { months: mortgageResult.amortizationSchedule };
  
  const inflectionPoint = useMemo(() => {
    if (!mortgageResult.inflectionMonth) return null;
    return {
      month: mortgageResult.inflectionMonth,
      year: Math.ceil(mortgageResult.inflectionMonth / 12)
    };
  }, [mortgageResult.inflectionMonth]);

  const formalizationCosts = mortgageResult.closingCosts.total;

  // Comparativa con el mercado de alquiler si hay propiedad vinculada
  const rentComparison = useMemo(() => {
    if (!selectedProperty) return null;
    const monthlyRent = selectedProperty.financials.estimatedMonthlyRent;
    if (!monthlyRent || monthlyRent <= 0) return null;
    const cashDifference = monthlyRent - monthlyPayment;
    return {
      monthlyRent,
      monthlyPayment,
      cashDifference, // Positivo = más barato pagar hipoteca que alquilar ese piso
      ratioDebtToRent: Math.round((monthlyPayment / monthlyRent) * 100),
    };
  }, [selectedProperty, monthlyPayment]);

  // 4. Exportador a CSV Client-Side
  const exportToCsv = useCallback(() => {
    if (!schedule.months || schedule.months.length === 0) return;

    const headers = [
      'Mes Global',
      'Año',
      'Mes del Año',
      'Cuota (€)',
      'Capital Amortizado (€)',
      'Intereses (€)',
      'Capital Amortizado Acumulado (€)',
      'Intereses Acumulados (€)',
      'Capital Pendiente (€)',
    ];

    const rows = schedule.months.map((m) => [
      m.month,
      Math.ceil(m.month / 12),
      ((m.month - 1) % 12) + 1,
      m.payment.toFixed(2),
      m.principalPayment.toFixed(2),
      m.interestPayment.toFixed(2),
      m.accumulatedPrincipal.toFixed(2),
      m.accumulatedInterest.toFixed(2),
      m.remainingBalance.toFixed(2),
    ]);

    const csvContent = [
      headers.join(';'),
      ...rows.map((r) => r.join(';')),
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `cuadro_amortizacion_${params.price}eur_${params.years}anios.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [schedule.months, params.price, params.years]);

  return {
    params,
    setParams,
    constraints,
    selectedProperty,
    selectProperty,
    clearPropertySelection,
    loanPrincipal,
    downPaymentPercent,
    monthlyPayment,
    schedule,
    inflectionPoint,
    formalizationCosts,
    rentComparison,
    investmentResult,
    mortgageResult,
    exportToCsv,
  };
}
