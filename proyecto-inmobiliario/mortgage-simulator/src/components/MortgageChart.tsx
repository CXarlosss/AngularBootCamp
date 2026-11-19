import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useMortgageStore } from '../store/useMortgageStore';

export function MortgageChart() {
  const { result } = useMortgageStore();

  const data = useMemo(() => {
    let accumulatedInterest = 0;
    let accumulatedPrincipal = 0;

    return result.yearlySchedule.map((yearData) => {
      accumulatedInterest += yearData.totalInterestPayment;
      accumulatedPrincipal += yearData.totalPrincipalPayment + (yearData.totalExtraPayment || 0);
      return {
        year: yearData.year,
        accumulatedPrincipal,
        accumulatedInterest,
        remainingBalance: yearData.remainingBalance
      };
    });
  }, [result.yearlySchedule]);

  if (!result || data.length === 0) return null;

  const inflectionYear = result.inflectionMonth ? Math.ceil(result.inflectionMonth / 12) : undefined;

  return (
    <div className="bg-card text-card-foreground p-6 rounded-xl shadow-sm border border-border mt-6">
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        Evolución de la Hipoteca
      </h2>
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPrincipal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
              </linearGradient>
              <linearGradient id="colorInterest" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="year" tickFormatter={(val) => `Año ${val}`} />
            <YAxis tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} />
            <Tooltip 
              formatter={(value: any) => [`${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })} €`, undefined]}
              labelFormatter={(label) => `Año ${label}`}
            />
            {inflectionYear && (
               <ReferenceLine x={inflectionYear} stroke="#10b981" strokeDasharray="3 3" label={{ position: 'top', value: 'Punto Inflexión', fill: '#10b981', fontSize: 12 }} />
            )}
            <Area 
              type="monotone" 
              dataKey="accumulatedPrincipal" 
              stackId="1" 
              stroke="#3b82f6" 
              fill="url(#colorPrincipal)" 
              name="Capital Amortizado"
            />
            <Area 
              type="monotone" 
              dataKey="accumulatedInterest" 
              stackId="1" 
              stroke="#ef4444" 
              fill="url(#colorInterest)" 
              name="Intereses Pagados"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
