import React from 'react';
import { PiggyBank, Landmark, TrendingDown, Target, Calculator, LineChart, Percent, Activity, Banknote } from 'lucide-react';
import type { InvestmentResult } from '../../../../../shared/src/lib/mortgage-engine';

interface MortgageKpisProps {
  loanPrincipal: number;
  monthlyPayment: number;
  totalInterest: number;
  inflectionPoint: { month: number; year: number } | null;
  formalizationCosts: number;
  rentComparison: {
    monthlyRent: number;
    monthlyPayment: number;
    cashDifference: number;
    ratioDebtToRent: number;
  } | null;
  investmentResult?: InvestmentResult;
}

export function MortgageKpis({
  loanPrincipal,
  monthlyPayment,
  totalInterest,
  inflectionPoint,
  formalizationCosts,
  rentComparison,
  investmentResult
}: MortgageKpisProps) {
  const totalToRepay = loanPrincipal + totalInterest;
  const interestPercentage = loanPrincipal > 0 ? (totalInterest / loanPrincipal) * 100 : 0;

  return (
    <div className="space-y-6">
      
      {/* SECCIÓN 1: Análisis del Préstamo */}
      <div>
        <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <Landmark className="text-slate-400" size={20} />
          Análisis del Préstamo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          
          {/* Cuota Mensual */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-slate-400">Cuota Mensual</p>
                <h3 className="text-3xl font-bold text-slate-100 mt-1">{monthlyPayment.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</h3>
              </div>
              <div className="p-2 bg-emerald-950/30 text-emerald-400 rounded-lg">
                <PiggyBank size={24} />
              </div>
            </div>
            {rentComparison && (
              <div className={`text-xs font-medium px-2 py-1.5 rounded flex items-center justify-between ${
                rentComparison.cashDifference > 0 ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'
              }`}>
                <span>vs Alquiler ({rentComparison.monthlyRent}€)</span>
                <span>{rentComparison.cashDifference > 0 ? '-' : '+'}{Math.abs(rentComparison.cashDifference).toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</span>
              </div>
            )}
            {!rentComparison && (
              <p className="text-xs text-slate-500">Estimación fija sin seguros asociados</p>
            )}
          </div>

          {/* Capital vs Total */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-slate-400">Préstamo Solicitado</p>
                <h3 className="text-2xl font-bold text-slate-100 mt-1">{loanPrincipal.toLocaleString('es-ES')} €</h3>
              </div>
            </div>
            <div className="mt-auto">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">A devolver (Total)</span>
                <span className="text-slate-300 font-medium">{totalToRepay.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5">
                <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, 100 - interestPercentage)}%` }}></div>
              </div>
            </div>
          </div>

          {/* Total Intereses */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-slate-400">Total Intereses</p>
                <h3 className="text-2xl font-bold text-red-400 mt-1">{totalInterest.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</h3>
              </div>
              <div className="p-2 bg-red-950/30 text-red-400 rounded-lg">
                <TrendingDown size={24} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-auto">
              Supone un +{interestPercentage.toFixed(1)}% sobre el capital prestado.
            </p>
          </div>

          {/* Gastos de Formalización */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-slate-400">Gastos Compraventa</p>
                <h3 className="text-2xl font-bold text-slate-300 mt-1">{formalizationCosts.toLocaleString('es-ES')} €</h3>
              </div>
              <div className="p-2 bg-slate-800 text-slate-400 rounded-lg">
                <Calculator size={24} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-auto">
              Incluye ITP, Notaría, Registro y Tasación.
            </p>
          </div>
          
        </div>
      </div>

      {/* SECCIÓN 2: Proyecciones de Inversión (Dark Glassmorphism) */}
      {investmentResult && (
        <div className="mt-8 relative">
          {/* Subtle Glow Background */}
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-indigo-500/20 rounded-2xl blur-lg opacity-50 pointer-events-none"></div>
          
          <div className="relative bg-[#0d121c]/90 backdrop-blur-xl border border-emerald-500/20 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-emerald-400 mb-6 flex items-center gap-2">
              <LineChart size={20} />
              Proyecciones de Inversión
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              
              {/* Cash Flow Mensual */}
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <Banknote size={16} className="text-emerald-500" />
                  <p className="text-sm font-medium text-slate-400">Cash Flow Neto / Mes</p>
                </div>
                <h3 className={`text-3xl font-bold ${investmentResult.monthlyCashFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {investmentResult.monthlyCashFlow >= 0 ? '+' : ''}
                  {investmentResult.monthlyCashFlow.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €
                </h3>
                <div className="mt-2 text-xs text-slate-500 space-y-1">
                  <div className="flex justify-between">
                    <span>NOI (Ingreso Op. Neto):</span>
                    <span className="text-slate-300">{investmentResult.monthlyNetOperatingIncome.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Deuda Mensual:</span>
                    <span className="text-slate-300">-{monthlyPayment.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</span>
                  </div>
                </div>
              </div>

              {/* Cash-on-Cash ROI */}
              <div className="flex flex-col border-t md:border-t-0 md:border-l border-slate-800/60 pt-4 md:pt-0 md:pl-6">
                <div className="flex items-center gap-2 mb-2">
                  <Percent size={16} className="text-emerald-500" />
                  <p className="text-sm font-medium text-slate-400">Cash-on-Cash ROI</p>
                </div>
                <h3 className="text-3xl font-bold text-slate-100">
                  {investmentResult.cashOnCashROI.toFixed(2)}%
                </h3>
                <p className="mt-2 text-xs text-slate-500">
                  Flujo Anual ({investmentResult.annualCashFlow.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €) / 
                  <br />Capital Inicial ({investmentResult.totalInitialInvestment.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €)
                </p>
              </div>

              {/* TIR / IRR */}
              <div className="flex flex-col border-t xl:border-t-0 xl:border-l border-slate-800/60 pt-4 xl:pt-0 xl:pl-6">
                <div className="flex items-center gap-2 mb-2">
                  <Activity size={16} className="text-indigo-400" />
                  <p className="text-sm font-medium text-slate-400">TIR (Retorno Interno)</p>
                </div>
                <h3 className="text-3xl font-bold text-indigo-300">
                  {investmentResult.irr.toFixed(2)}%
                </h3>
                <p className="mt-2 text-xs text-slate-500">
                  Tasa que iguala a cero el VAN proyectado con venta futura.
                </p>
              </div>

              {/* VAN / NPV */}
              <div className="flex flex-col border-t md:border-t-0 md:border-l border-slate-800/60 pt-4 md:pt-0 md:pl-6">
                <div className="flex items-center gap-2 mb-2">
                  <Target size={16} className="text-indigo-400" />
                  <p className="text-sm font-medium text-slate-400">VAN (Valor Actual Neto)</p>
                </div>
                <h3 className={`text-3xl font-bold ${investmentResult.npv >= 0 ? 'text-emerald-300' : 'text-red-400'}`}>
                  {investmentResult.npv.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €
                </h3>
                <p className="mt-2 text-xs text-slate-500">
                  Valor presente del proyecto descontado al WACC asumiendo venta proyectada.
                </p>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
