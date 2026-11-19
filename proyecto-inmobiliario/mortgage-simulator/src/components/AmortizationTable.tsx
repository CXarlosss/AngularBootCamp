import { useState } from 'react';
import { useMortgageStore } from '../store/useMortgageStore';
import { Download, ChevronRight, ChevronDown, Plus, Trash2, PiggyBank, Clock, Euro } from 'lucide-react';
import type { ExtraPaymentConfig } from '../../../../shared/src/lib/mortgage-engine';

export function AmortizationTable() {
  const { result, params, addExtraPayment, removeExtraPayment } = useMortgageStore();
  const [expandedYears, setExpandedYears] = useState<number[]>([]);
  const [newExtra, setNewExtra] = useState<Partial<ExtraPaymentConfig>>({ month: 12, amount: 10000, type: 'reduce_term' });

  if (!result || result.yearlySchedule.length === 0) return null;

  const toggleYear = (year: number) => {
    setExpandedYears(prev => 
      prev.includes(year) ? prev.filter(y => y !== year) : [...prev, year]
    );
  };

  const handleAddExtra = () => {
    if (newExtra.month && newExtra.amount && newExtra.type) {
      addExtraPayment(newExtra as ExtraPaymentConfig);
    }
  };

  const exportCSV = () => {
    const headers = ['Mes', 'Año', 'Cuota Base (€)', 'Capital (€)', 'Intereses (€)', 'Extra (€)', 'Total Pagado (€)', 'Capital Pendiente (€)'];
    const csvContent = [
      headers.join(','),
      ...result.amortizationSchedule.map(row => 
        [
          row.month, 
          Math.ceil(row.month / 12),
          row.payment.toFixed(2), 
          row.principalPayment.toFixed(2), 
          row.interestPayment.toFixed(2), 
          row.extraPayment.toFixed(2),
          (row.principalPayment + row.interestPayment + row.extraPayment).toFixed(2),
          row.remainingBalance.toFixed(2)
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'amortizacion_institucional.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalExtraPaid = result.amortizationSchedule.reduce((sum, row) => sum + row.extraPayment, 0);

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl text-slate-100 p-6 rounded-2xl shadow-2xl border border-slate-700/50 mt-6 relative overflow-hidden">
      {/* Glow Effect */}
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 pointer-events-none"></div>
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 pointer-events-none"></div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 relative z-10 gap-4">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">Cuadro de Amortización</h2>
          <p className="text-slate-400 text-sm">Desglose anual interactivo y estrategia de reducción</p>
        </div>
        <button 
          onClick={exportCSV}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 px-4 py-2 rounded-lg transition-colors text-sm font-medium shadow-lg"
        >
          <Download size={16} /> Exportar CSV
        </button>
      </div>

      {/* Tarjetas HUD de Telemetría */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 relative z-10">
        <div className="glassmorphism rounded-xl p-5 border border-emerald-500/30 bg-emerald-900/10 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
              <Clock size={20} />
            </div>
            <h3 className="text-sm font-medium text-slate-300">Plazo Ahorrado</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            {result.monthsSaved > 0 ? (
              <>
                {Math.floor(result.monthsSaved / 12)}<span className="text-lg text-emerald-400 ml-1 mr-2">años</span>
                {result.monthsSaved % 12}<span className="text-lg text-emerald-400 ml-1">meses</span>
              </>
            ) : (
              <span className="text-slate-500">0 meses</span>
            )}
          </p>
        </div>

        <div className="glassmorphism rounded-xl p-5 border border-blue-500/30 bg-blue-900/10 shadow-[0_0_15px_rgba(59,130,246,0.05)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
              <PiggyBank size={20} />
            </div>
            <h3 className="text-sm font-medium text-slate-300">Total Extra Aportado</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            {totalExtraPaid.toLocaleString(undefined, { maximumFractionDigits: 0 })} <span className="text-blue-400 text-lg">€</span>
          </p>
        </div>

        <div className="glassmorphism rounded-xl p-5 border border-purple-500/30 bg-purple-900/10 shadow-[0_0_15px_rgba(168,85,247,0.05)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
              <Euro size={20} />
            </div>
            <h3 className="text-sm font-medium text-slate-300">Última Cuota</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            {result.amortizationSchedule[result.amortizationSchedule.length - 1]?.payment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-purple-400 text-lg">€/m</span>
          </p>
        </div>
      </div>

      {/* Amortización Extra Panel */}
      <div className="glassmorphism rounded-xl border border-slate-700/60 p-5 mb-8 relative z-10">
        <h3 className="text-lg font-semibold mb-4 text-white">Estrategia de Amortización Anticipada</h3>
        
        {params.extraPayments && params.extraPayments.length > 0 && (
          <div className="space-y-3 mb-5">
            {params.extraPayments.map((ep, idx) => (
              <div key={idx} className="flex items-center justify-between bg-slate-800/80 p-3 rounded-lg border border-slate-600/50 text-sm">
                <div className="flex items-center gap-4">
                  <div className="font-bold text-blue-400 text-lg">{ep.amount.toLocaleString()} €</div>
                  <div className="text-slate-300">Mes {ep.month}</div>
                  <div className={`px-2 py-1 rounded text-xs font-semibold ${ep.type === 'reduce_term' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-purple-500/20 text-purple-400'}`}>
                    {ep.type === 'reduce_term' ? 'Reduce Plazo' : 'Reduce Cuota'}
                  </div>
                </div>
                <button onClick={() => removeExtraPayment(idx)} className="text-red-400 hover:text-red-300 transition-colors p-2 bg-red-400/10 hover:bg-red-400/20 rounded">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
          <div>
            <label className="text-xs font-medium text-slate-400 block mb-2">Importe (€)</label>
            <input 
              type="number" value={newExtra.amount} 
              onChange={e => setNewExtra({...newExtra, amount: parseFloat(e.target.value)})} 
              className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-blue-500" 
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-400 block mb-2">Mes de ejecución</label>
            <input 
              type="number" min="1" max={params.years * 12} value={newExtra.month} 
              onChange={e => setNewExtra({...newExtra, month: parseInt(e.target.value)})} 
              className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-blue-500" 
            />
          </div>
          <div className="md:col-span-2 flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="text-xs font-medium text-slate-400 block mb-2">Estrategia</label>
              {/* Segmented Control */}
              <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
                <button 
                  onClick={() => setNewExtra({...newExtra, type: 'reduce_term'})}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    newExtra.type === 'reduce_term' 
                      ? 'bg-emerald-600/30 text-emerald-400 shadow-sm' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Reducir Plazo
                </button>
                <button 
                  onClick={() => setNewExtra({...newExtra, type: 'reduce_payment'})}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    newExtra.type === 'reduce_payment' 
                      ? 'bg-purple-600/30 text-purple-400 shadow-sm' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Reducir Cuota
                </button>
              </div>
            </div>
            <button 
              onClick={handleAddExtra} 
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-900/20"
            >
              <Plus size={18} /> Inyectar
            </button>
          </div>
        </div>
      </div>

      {/* Tabla Colapsable */}
      <div className="relative z-10 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900/80">
        <div className="grid grid-cols-12 gap-4 p-4 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700/60 bg-slate-800/80">
          <div className="col-span-2 pl-4">Período</div>
          <div className="col-span-2 text-right">Cuota Total</div>
          <div className="col-span-3 text-center">Composición (Capital / Interés)</div>
          <div className="col-span-2 text-right">Amort. Extra</div>
          <div className="col-span-3 text-right pr-4">Capital Pendiente</div>
        </div>

        <div className="divide-y divide-slate-700/50 max-h-[500px] overflow-y-auto custom-scrollbar">
          {result.yearlySchedule.map((yearData) => {
            const isExpanded = expandedYears.includes(yearData.year);
            // Barra de progreso visual para el año
            const principalPct = (yearData.totalPrincipalPayment / (yearData.totalPrincipalPayment + yearData.totalInterestPayment)) * 100;
            
            return (
              <div key={yearData.year} className="bg-slate-900/40">
                <div 
                  onClick={() => toggleYear(yearData.year)}
                  className="grid grid-cols-12 gap-4 p-4 items-center cursor-pointer hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="col-span-2 flex items-center gap-2 pl-2">
                    <div className={`p-1 rounded transition-transform ${isExpanded ? 'bg-blue-500/20 text-blue-400 rotate-180' : 'text-slate-500 group-hover:text-blue-400 group-hover:bg-blue-500/10'}`}>
                      <ChevronDown size={16} />
                    </div>
                    <span className="font-bold text-white">Año {yearData.year}</span>
                  </div>
                  <div className="col-span-2 text-right font-semibold text-slate-200">
                    {yearData.totalPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
                  </div>
                  <div className="col-span-3">
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
                      <div className="h-full bg-blue-500" style={{ width: `${principalPct}%` }}></div>
                      <div className="h-full bg-red-500" style={{ width: `${100 - principalPct}%` }}></div>
                    </div>
                    <div className="flex justify-between mt-1 text-[10px] font-medium">
                      <span className="text-blue-400">{yearData.totalPrincipalPayment.toLocaleString(undefined, { maximumFractionDigits: 0 })}€</span>
                      <span className="text-red-400">{yearData.totalInterestPayment.toLocaleString(undefined, { maximumFractionDigits: 0 })}€</span>
                    </div>
                  </div>
                  <div className="col-span-2 text-right">
                    {yearData.totalExtraPayment > 0 ? (
                      <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                        +{yearData.totalExtraPayment.toLocaleString()} €
                      </span>
                    ) : (
                      <span className="text-slate-600">-</span>
                    )}
                  </div>
                  <div className="col-span-3 text-right pr-4 font-bold text-white">
                    {yearData.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-slate-950/50 border-t border-slate-800/50">
                    {yearData.months.map(monthData => (
                      <div key={monthData.month} className="grid grid-cols-12 gap-4 py-2 px-4 items-center text-sm border-b border-slate-800/30 last:border-0 hover:bg-slate-900 transition-colors">
                        <div className="col-span-2 pl-10 text-slate-400">
                          Mes {monthData.month}
                        </div>
                        <div className="col-span-2 text-right text-slate-300">
                          {monthData.payment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
                        </div>
                        <div className="col-span-3 flex justify-between text-xs px-2">
                          <span className="text-blue-400/80">{monthData.principalPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</span>
                          <span className="text-slate-600">/</span>
                          <span className="text-red-400/80">{monthData.interestPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</span>
                        </div>
                        <div className="col-span-2 text-right">
                          {monthData.extraPayment > 0 ? (
                            <span className="text-emerald-400 text-xs font-semibold">{monthData.extraPayment.toLocaleString()} €</span>
                          ) : (
                            <span className="text-slate-700">-</span>
                          )}
                        </div>
                        <div className="col-span-3 text-right pr-4 text-slate-400">
                          {monthData.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
