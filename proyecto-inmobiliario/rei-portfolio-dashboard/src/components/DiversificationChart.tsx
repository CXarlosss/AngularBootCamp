import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { PortfolioProperty } from '../../../shared/src/types';

interface DiversificationChartProps {
  properties: PortfolioProperty[];
}

// Mockup colors: Green, Blue, Purple, Dark Blue
const COLORS = ['#10b981', '#3b82f6', '#4f46e5', '#8b5cf6', '#6366f1', '#06b6d4'];

export const DiversificationChart = ({ properties }: DiversificationChartProps) => {
  
  const data = useMemo(() => {
    const districts: Record<string, number> = {};
    let totalInvested = 0;

    properties.forEach(pp => {
      const invested = (pp.downPayment || 0) + (pp.closingCosts || 0) + (pp.renovationCost || 0);
      const district = pp.property.district || pp.property.city || 'Unknown';
      
      if (!districts[district]) {
        districts[district] = 0;
      }
      districts[district] += invested;
      totalInvested += invested;
    });

    return Object.entries(districts)
      .map(([name, value]) => ({
        name,
        value,
        percentage: totalInvested > 0 ? (value / totalInvested) * 100 : 0
      }))
      .sort((a, b) => b.value - a.value); // Sort descending
  }, [properties]);

  if (properties.length === 0) return null;

  return (
    <Card className="w-full h-full glass border-emerald-500/10 flex flex-col bg-slate-900/60 shadow-xl shadow-black/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-bold tracking-widest text-slate-300 uppercase">
          Geographic Diversification
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="40%"
              cy="50%"
              innerRadius={70}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: any, name: string, props: any) => [
                `$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })} (${props.payload.percentage.toFixed(1)}%)`,
                name
              ]}
              contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid #334155', borderRadius: '8px', color: '#f8fafc', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
              itemStyle={{ fontSize: '13px', fontWeight: '500' }}
            />
            <Legend 
              layout="vertical" 
              verticalAlign="middle" 
              align="right" 
              iconType="circle"
              wrapperStyle={{ fontSize: '13px', color: '#cbd5e1' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

