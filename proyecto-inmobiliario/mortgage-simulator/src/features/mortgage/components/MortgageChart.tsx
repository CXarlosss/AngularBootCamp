import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';

interface ScheduleMonth {
  month: number;
  payment: number;
  principalPayment: number;
  interestPayment: number;
  remainingBalance: number;
  accumulatedInterest: number;
  accumulatedPrincipal: number;
}

interface MortgageChartProps {
  schedule: { months: ScheduleMonth[] };
  inflectionPoint: { month: number; year: number } | null;
}

export function MortgageChart({ schedule, inflectionPoint }: MortgageChartProps) {
  // Para que el gráfico no sea tan denso, podemos coger un punto por año o dejarlo mensual
  const data = schedule.months.filter(m => m.month % 12 === 0 || m.month === 1).map(m => ({
    year: Math.ceil(m.month / 12),
    CapitalPagado: Math.round(m.accumulatedPrincipal),
    InteresesPagados: Math.round(m.accumulatedInterest),
    CapitalPendiente: Math.round(m.remainingBalance)
  }));

  const formatYAxis = (tickItem: number) => {
    if (tickItem >= 1000) {
      return `${(tickItem / 1000).toFixed(0)}k €`;
    }
    return `${tickItem} €`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 border border-slate-700 p-4 rounded-lg shadow-xl">
          <p className="text-slate-300 font-bold mb-2">Año {label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-slate-400">{entry.name}:</span>
              <span className="font-semibold text-slate-100">{entry.value.toLocaleString('es-ES')} €</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg mb-8">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">Evolución de la Amortización</h3>
          <p className="text-sm text-slate-400">Capital acumulado vs Intereses acumulados a lo largo del tiempo.</p>
        </div>
      </div>
      
      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorCapital" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
              </linearGradient>
              <linearGradient id="colorIntereses" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis 
              dataKey="year" 
              stroke="#64748b" 
              tick={{fill: '#64748b', fontSize: 12}} 
              tickMargin={10}
              tickFormatter={(val) => `A. ${val}`}
            />
            <YAxis 
              stroke="#64748b" 
              tick={{fill: '#64748b', fontSize: 12}}
              tickFormatter={formatYAxis}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            
            {inflectionPoint && (
              <ReferenceLine 
                x={inflectionPoint.year} 
                stroke="#3b82f6" 
                strokeDasharray="3 3" 
                label={{ position: 'top', value: 'Inflexión', fill: '#3b82f6', fontSize: 12 }} 
              />
            )}
            
            <Area 
              type="monotone" 
              dataKey="CapitalPagado" 
              name="Capital Amortizado"
              stroke="#10b981" 
              fillOpacity={1} 
              fill="url(#colorCapital)" 
            />
            <Area 
              type="monotone" 
              dataKey="InteresesPagados" 
              name="Intereses Pagados"
              stroke="#f43f5e" 
              fillOpacity={1} 
              fill="url(#colorIntereses)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
