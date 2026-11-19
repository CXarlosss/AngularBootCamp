import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import type { PortfolioKPIs } from '../models/types';
import { TrendingUp, ArrowUpRight } from 'lucide-react';

interface KPICardsProps {
  kpis: PortfolioKPIs | null;
}

export const KPICards = ({ kpis }: KPICardsProps) => {
  if (!kpis) return null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-1 gap-5 h-full">
      {/* Average Cap Rate Card */}
      <Card className="flex-1 rounded-2xl border border-emerald-500/30 bg-[#161c28]/80 backdrop-blur-xl relative overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.35)] shadow-emerald-950/20 hover:border-emerald-500/50 transition-all duration-300">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
        
        <CardHeader className="flex flex-row items-center justify-between pb-1 pt-6 px-6 relative z-10">
          <CardTitle className="text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase font-mono">
            Average Cap Rate
          </CardTitle>
          <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </CardHeader>

        <CardContent className="px-6 pb-6 pt-2 relative z-10 flex flex-col justify-end">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl xl:text-5xl font-extrabold text-white tracking-tight">
              {kpis.averageCapRate.toFixed(1)}%
            </span>
            <TrendingUp className="h-5 w-5 text-emerald-400 mb-1" />
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium tracking-wide">
            Current Portfolio Avg
          </p>
        </CardContent>
      </Card>

      {/* Net Cashflow Card */}
      <Card className="flex-1 rounded-2xl border border-indigo-500/30 bg-[#161c28]/80 backdrop-blur-xl relative overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.35)] shadow-indigo-950/20 hover:border-indigo-500/50 transition-all duration-300">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
        
        <CardHeader className="flex flex-row items-center justify-between pb-1 pt-6 px-6 relative z-10">
          <CardTitle className="text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase font-mono">
            Net Cashflow (Monthly)
          </CardTitle>
          <span className="text-[11px] font-semibold text-indigo-400/80 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
            USD
          </span>
        </CardHeader>

        <CardContent className="px-6 pb-6 pt-2 relative z-10 flex flex-col justify-end">
          <div className="flex items-baseline">
            <span className="text-4xl xl:text-5xl font-extrabold text-white tracking-tight">
              ${kpis.netMonthlyCashflow.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium tracking-wide">
            Total Portfolio Income
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
