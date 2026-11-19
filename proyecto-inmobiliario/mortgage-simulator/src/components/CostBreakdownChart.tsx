import { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useMortgageStore } from '../store/useMortgageStore';

export function CostBreakdownChart() {
  const { result, params } = useMortgageStore();

  const data = useMemo(() => {
    if (!result) return [];
    return [
      { name: 'Capital Prestado', value: result.loanAmount, color: '#3b82f6' }, // blue
      { name: 'Intereses Totales', value: result.totalInterest, color: '#ef4444' }, // red
      { name: 'Gastos Iniciales', value: result.closingCosts.total, color: '#10b981' }, // green
      { name: 'Entrada Inicial', value: params.downPayment, color: '#f59e0b' } // amber
    ];
  }, [result, params.downPayment]);

  if (!result || data.length === 0) return null;

  return (
    <div className="bg-card text-card-foreground p-6 rounded-xl shadow-sm border border-border mt-6">
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        Reparto del Coste Total
      </h2>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={80}
              outerRadius={110}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: any) => [`${Number(value).toLocaleString()} €`, undefined]}
            />
            <Legend verticalAlign="bottom" height={36}/>
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
