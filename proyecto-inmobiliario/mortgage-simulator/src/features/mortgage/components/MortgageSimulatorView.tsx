import React from 'react';
import { useSimulatorStore } from '../../../store/useSimulatorStore';
import { PropertySelector } from './PropertySelector';
import { SimulatorControls } from './SimulatorControls';
import { InvestmentKPIs } from './InvestmentKPIs';
import { MortgageChart } from './MortgageChart';
import { AmortizationTable } from './AmortizationTable';
import { Calculator } from 'lucide-react';

export function MortgageSimulatorView() {
  const { mortgageResult } = useSimulatorStore();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-800">
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <Calculator size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Simulador de Hipotecas Pro</h1>
            <p className="text-sm text-slate-400">Calculadora financiera avanzada con cuadro de amortización y proyecciones de inversión.</p>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Columna Izquierda: Controles (Sticky) */}
          <div className="w-full lg:w-4/12 space-y-6">
            <div className="lg:sticky lg:top-8 h-auto lg:h-[calc(100vh-8rem)] overflow-y-auto custom-scrollbar">
              {/* <PropertySelector /> */}
              <SimulatorControls />
            </div>
          </div>

          {/* Columna Derecha: Visualización de Datos */}
          <div className="w-full lg:w-8/12 space-y-6">
            <InvestmentKPIs />
            
            <MortgageChart 
              schedule={{ months: mortgageResult.amortizationSchedule }}
              inflectionPoint={mortgageResult.inflectionMonth ? { month: mortgageResult.inflectionMonth, year: Math.ceil(mortgageResult.inflectionMonth / 12) } : null}
            />

            <AmortizationTable 
              schedule={{ months: mortgageResult.amortizationSchedule }}
              onExportCsv={() => {
                // TODO: export logic
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
