import React, { useState } from 'react';
import { Download, ChevronDown, ChevronRight } from 'lucide-react';

interface ScheduleMonth {
  month: number;
  payment: number;
  principalPayment: number;
  interestPayment: number;
  remainingBalance: number;
  accumulatedInterest: number;
  accumulatedPrincipal: number;
}

interface AmortizationTableProps {
  schedule: { months: ScheduleMonth[] };
  onExportCsv: () => void;
}

export function AmortizationTable({ schedule, onExportCsv }: AmortizationTableProps) {
  const [expandedYears, setExpandedYears] = useState<Record<number, boolean>>({});

  // Group by year
  const yearlyData = schedule.months.reduce((acc, month) => {
    const year = Math.ceil(month.month / 12);
    if (!acc[year]) acc[year] = [];
    acc[year].push(month);
    return acc;
  }, {} as Record<number, ScheduleMonth[]>);

  const toggleYear = (year: number) => {
    setExpandedYears(prev => ({ ...prev, [year]: !prev[year] }));
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">Cuadro de Amortización</h3>
          <p className="text-sm text-slate-400">Desglose anual y mensual del préstamo.</p>
        </div>
        <button 
          onClick={onExportCsv}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg transition-colors border border-slate-700"
        >
          <Download size={16} className="text-emerald-400" />
          Exportar CSV
        </button>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-4 font-semibold">Periodo</th>
              <th className="px-6 py-4 font-semibold text-right">Cuota</th>
              <th className="px-6 py-4 font-semibold text-right text-emerald-400/70">Capital</th>
              <th className="px-6 py-4 font-semibold text-right text-red-400/70">Intereses</th>
              <th className="px-6 py-4 font-semibold text-right">Pendiente</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {Object.entries(yearlyData).map(([yearStr, months]) => {
              const year = parseInt(yearStr);
              const isExpanded = !!expandedYears[year];
              
              // Sumatorio del año
              const totalPrincipal = months.reduce((sum, m) => sum + m.principalPayment, 0);
              const totalInterest = months.reduce((sum, m) => sum + m.interestPayment, 0);
              const totalPayment = months.reduce((sum, m) => sum + m.payment, 0);
              const endBalance = months[months.length - 1].remainingBalance;

              return (
                <React.Fragment key={`year-${year}`}>
                  {/* Fila del Año */}
                  <tr 
                    onClick={() => toggleYear(year)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-3 font-medium text-slate-200 flex items-center gap-2">
                      {isExpanded ? <ChevronDown size={16} className="text-slate-500"/> : <ChevronRight size={16} className="text-slate-500"/>}
                      Año {year}
                    </td>
                    <td className="px-6 py-3 text-right">{totalPayment.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</td>
                    <td className="px-6 py-3 text-right text-emerald-400/80">{totalPrincipal.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</td>
                    <td className="px-6 py-3 text-right text-red-400/80">{totalInterest.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</td>
                    <td className="px-6 py-3 text-right font-medium text-slate-400">{endBalance.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €</td>
                  </tr>
                  
                  {/* Filas de los Meses */}
                  {isExpanded && months.map(m => (
                    <tr key={`month-${m.month}`} className="bg-slate-950/30 text-xs">
                      <td className="px-6 py-2 pl-12 text-slate-500">Mes {((m.month - 1) % 12) + 1}</td>
                      <td className="px-6 py-2 text-right text-slate-400">{m.payment.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €</td>
                      <td className="px-6 py-2 text-right text-emerald-500/60">{m.principalPayment.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €</td>
                      <td className="px-6 py-2 text-right text-red-500/60">{m.interestPayment.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €</td>
                      <td className="px-6 py-2 text-right text-slate-500">{m.remainingBalance.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €</td>
                    </tr>
                  ))}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
