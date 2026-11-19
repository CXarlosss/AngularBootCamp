import type { CashFlowProjection } from '../models/types';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useDashboardStore } from '../store/useDashboardStore';

interface ProjectionChartProps {
  data: CashFlowProjection[];
  years: 10 | 20 | 30;
  setYears: (years: 10 | 20 | 30) => void;
}

export const ProjectionChart = ({ data, years, setYears }: ProjectionChartProps) => {
  const { activeScenario } = useDashboardStore();

  const getScenarioColor = () => {
    switch (activeScenario) {
      case 'Optimistic': return '#10b981'; // emerald-500
      case 'Base': return '#3b82f6'; // blue-500
      case 'Pessimistic': return '#f43f5e'; // rose-500
      case 'Custom': return '#a855f7'; // purple-500
      default: return '#10b981';
    }
  };

  const activeColor = getScenarioColor();

  // Compute total value for each year to match the single green line in the mockup
  const chartData = data.map(d => ({
    ...d,
    totalValue: d.investedCapital + d.appreciation
  }));

  return (
    <Card className="w-full h-full min-h-[400px] rounded-2xl border border-slate-700/50 bg-[#161c28]/80 backdrop-blur-xl relative overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.35)] flex flex-col transition-colors duration-500" style={{ borderColor: `${activeColor}40`, boxShadow: `0 8px 30px ${activeColor}20` }}>
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
        <CardTitle className="text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase font-mono">
          {years}-Year Portfolio Projection
        </CardTitle>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Years</span>
            <select 
              value={years} 
              onChange={(e) => setYears(Number(e.target.value) as 10 | 20 | 30)}
              className="bg-[#111520] text-slate-300 border border-slate-700/50 rounded-lg px-3 py-1 outline-none transition-colors duration-300"
              style={{ focus: { borderColor: activeColor } } as any}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={30}>30</option>
            </select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 20, right: 10, left: 10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={activeColor} stopOpacity={0.6}/>
                <stop offset="95%" stopColor={activeColor} stopOpacity={0.0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="transparent" vertical={false} horizontal={true} className="stroke-slate-700/10" />
            <XAxis 
              dataKey="year" 
              stroke="#64748b" 
              tick={{ fill: '#64748b', fontSize: 12 }} 
              tickLine={false} 
              axisLine={false}
              dy={10}
            />
            <YAxis 
              stroke="#64748b" 
              tickFormatter={(val) => `$${(val / 1000000).toFixed(0)}M`}
              tick={{ fill: '#64748b', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              dx={-10}
              label={{ value: 'Forecasted Total Value', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12, style: { textAnchor: 'middle' } }}
            />
            <Tooltip 
              formatter={(value: any) => [`$${(Number(value) / 1000000).toFixed(2)}M`, 'Total Value']}
              labelFormatter={(label) => `Year ${label}`}
              contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: `1px solid ${activeColor}`, borderRadius: '8px', color: '#f8fafc', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
              itemStyle={{ fontSize: '13px', fontWeight: 'bold', color: activeColor }}
            />
            <Area
              type="monotone"
              dataKey="totalValue"
              stroke={activeColor}
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorTotal)"
              activeDot={{ r: 6, fill: activeColor, stroke: '#0f172a', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={800}
              animationEasing="ease-in-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

