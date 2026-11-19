import React, { useMemo } from 'react';
import { useCanvasStore } from '../store/useCanvasStore';
import { useProperties } from '../../../../../geospatial-explorer/src/hooks/useProperties';
import { calculateMortgage } from '../../../../../shared/src/lib/mortgage-engine';

export const PitchDeckOverlay: React.FC = () => {
  const { presentationMode, setPresentationMode, cards } = useCanvasStore();
  const { properties } = useProperties();

  // Calcular métricas agregadas solo de las tarjetas en el lienzo
  const aggregatedMetrics = useMemo(() => {
    let totalValue = 0;
    let totalMortgage = 0;
    let totalRent = 0;
    let totalDownPayment = 0;

    cards.forEach(card => {
      const prop = properties.find(p => p.id === card.id);
      if (prop) {
        totalValue += prop.price;
        const mortgage = calculateMortgage({
          propertyPrice: prop.price,
          downPayment: prop.price * 0.2,
          years: 30,
          annualInterestRate: 3
        });
        totalDownPayment += prop.price * 0.2;
        totalMortgage += mortgage.monthlyPayment;
        totalRent += prop.financials.estimatedMonthlyRent;
      }
    });

    const netCashFlow = totalRent - totalMortgage;
    const blendedYield = totalValue > 0 ? ((totalRent * 12) / totalValue) * 100 : 0;
    const cashOnCash = totalDownPayment > 0 ? ((netCashFlow * 12) / totalDownPayment) * 100 : 0;

    return { totalValue, totalDownPayment, totalRent, netCashFlow, blendedYield, cashOnCash };
  }, [cards, properties]);

  if (!presentationMode) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-50 flex flex-col justify-between">
      {/* HEADER: Watermark / Confidential */}
      <div className="w-full h-16 bg-[#0a0d14]/80 backdrop-blur-xl border-b border-[#1e293b]/50 flex items-center justify-between px-8 pointer-events-auto">
        <div className="flex items-center space-x-4">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-emerald-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="text-white font-bold text-sm">PT</span>
          </div>
          <div className="flex flex-col">
            <span className="text-white font-bold tracking-widest text-sm">PROPTECH SUITE</span>
            <span className="text-emerald-500 text-[10px] font-mono tracking-widest uppercase">Investment Memorandum</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-6">
          <span className="text-slate-400 font-mono text-xs uppercase tracking-widest">
            {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
          <div className="px-3 py-1 bg-rose-500/10 border border-rose-500/30 rounded text-rose-500 font-mono text-[10px] tracking-widest uppercase shadow-[0_0_10px_rgba(244,63,94,0.2)]">
            Strictly Confidential
          </div>
        </div>
      </div>

      {/* FOOTER: Controls & Aggregated KPIs */}
      <div className="w-full flex items-end justify-between p-8 pointer-events-none">
        
        {/* Controles (Pointer events auto para poder hacer click) */}
        <div className="flex flex-col space-y-3 pointer-events-auto">
          <button 
            onClick={() => {
              window.dispatchEvent(new CustomEvent('export-canvas-pdf'));
            }}
            className="w-48 h-12 bg-[#1e293b]/80 backdrop-blur-md border border-slate-700/50 hover:border-slate-500 rounded-lg text-white font-medium flex items-center justify-center space-x-2 transition-all shadow-lg"
          >
            <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Export PDF (16:9)</span>
          </button>
          
          <button 
            onClick={() => setPresentationMode(false)}
            className="w-48 h-12 bg-rose-500/10 hover:bg-rose-500/20 backdrop-blur-md border border-rose-500/30 rounded-lg text-rose-400 font-medium transition-all shadow-[0_0_15px_rgba(244,63,94,0.1)]"
          >
            Exit Pitch Deck
          </button>
        </div>

        {/* KPIs Consolidados (HUD) */}
        {cards.length > 0 && (
          <div className="bg-[#0f172a]/90 backdrop-blur-xl border border-[#1e293b] p-6 rounded-2xl shadow-2xl flex space-x-8 pointer-events-auto">
            <div className="flex flex-col">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Assets</span>
              <span className="text-white text-3xl font-light font-mono">{cards.length}</span>
            </div>
            <div className="w-px h-12 bg-slate-800 self-center"></div>
            <div className="flex flex-col">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Capital Required</span>
              <span className="text-white text-3xl font-light font-mono">${(aggregatedMetrics.totalDownPayment / 1000).toFixed(1)}k</span>
            </div>
            <div className="w-px h-12 bg-slate-800 self-center"></div>
            <div className="flex flex-col">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Net Cashflow</span>
              <span className={`text-3xl font-light font-mono ${aggregatedMetrics.netCashFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                ${Math.abs(Math.round(aggregatedMetrics.netCashFlow)).toLocaleString()}
                <span className="text-sm text-slate-500 ml-1">/mo</span>
              </span>
            </div>
            <div className="w-px h-12 bg-slate-800 self-center"></div>
            <div className="flex flex-col">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Blended Yield</span>
              <span className="text-emerald-400 text-3xl font-light font-mono">{aggregatedMetrics.blendedYield.toFixed(2)}%</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
